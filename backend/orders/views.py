import uuid

from django.db import transaction
from django.shortcuts import get_object_or_404

from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .models import Order, OrderItem, CustomerAddress
from .serializers import OrderSerializer
from cart.models import Cart
from users.permissions import IsCustomer


ADDRESS_FIELDS = [
    "full_name",
    "phone",
    "address",
    "city",
    "state",
    "pincode",
]


def normalize_address(data):
    """Return a clean address dictionary and a list of missing fields."""
    address = {
        field: str(data.get(field) or "").strip()
        for field in ADDRESS_FIELDS
    }
    missing = [field for field in ADDRESS_FIELDS if not address[field]]
    return address, missing


class SavedAddressView(APIView):
    permission_classes = [IsAuthenticated, IsCustomer]

    def get(self, request):
        saved_address = CustomerAddress.objects.filter(
            customer=request.user
        ).first()

        if not saved_address:
            return Response(None, status=status.HTTP_200_OK)

        return Response({
            field: getattr(saved_address, field)
            for field in ADDRESS_FIELDS
        })

    def put(self, request):
        """Create or replace the customer's preferred delivery address."""
        address, missing = normalize_address(request.data)

        if missing:
            return Response(
                {"detail": "Address fields required: " + ", ".join(missing)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        saved_address, _ = CustomerAddress.objects.update_or_create(
            customer=request.user,
            defaults=address,
        )

        return Response({
            field: getattr(saved_address, field)
            for field in ADDRESS_FIELDS
        }, status=status.HTTP_200_OK)

    def patch(self, request):
        """Update supplied address fields while preserving the rest."""
        saved_address = CustomerAddress.objects.filter(
            customer=request.user
        ).first()

        current = {
            field: getattr(saved_address, field) if saved_address else ""
            for field in ADDRESS_FIELDS
        }
        for field in ADDRESS_FIELDS:
            if field in request.data:
                current[field] = request.data.get(field)

        address, missing = normalize_address(current)
        if missing:
            return Response(
                {
                    "detail": (
                        "Complete the delivery address. Missing fields: "
                        + ", ".join(missing)
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        saved_address, _ = CustomerAddress.objects.update_or_create(
            customer=request.user,
            defaults=address,
        )

        return Response({
            field: getattr(saved_address, field)
            for field in ADDRESS_FIELDS
        }, status=status.HTTP_200_OK)


class CheckoutView(APIView):
    permission_classes = [IsAuthenticated, IsCustomer]

    @transaction.atomic
    def post(self, request):
        cart = Cart.objects.filter(user=request.user).first()

        if not cart or not cart.items.exists():
            return Response(
                {"detail": "Your cart is empty"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Accept both nested {"address": {...}} and direct address payloads.
        address_data = request.data.get("address")
        if not isinstance(address_data, dict):
            address_data = request.data

        address, missing = normalize_address(address_data)
        if missing:
            return Response(
                {"detail": "Address fields required: " + ", ".join(missing)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # When requested, create or update the customer's preferred address.
        if request.data.get("save_address", True):
            CustomerAddress.objects.update_or_create(
                customer=request.user,
                defaults=address,
            )

        order = Order.objects.create(
            customer=request.user,
            order_number="PP-" + uuid.uuid4().hex[:10].upper(),
            payment_method=request.data.get("payment_method", "COD"),
            drop_off=request.data.get("drop_off", "HAND_TO_ME"),
            **address,
        )

        for row in cart.items.select_related("product", "product__seller"):
            product = row.product
            OrderItem.objects.create(
                order=order,
                product=product,
                seller=product.seller,
                product_title=product.title,
                product_brand=product.brand,
                pot_size=product.pot_size,
                image_url=product.imageUrl,
                unit_price=product.price,
                quantity=row.quantity,
            )

        cart.items.all().delete()

        return Response(
            OrderSerializer(order).data,
            status=status.HTTP_201_CREATED,
        )


class MyOrdersView(APIView):
    permission_classes = [IsAuthenticated, IsCustomer]

    def get(self, request):
        orders = Order.objects.filter(
            customer=request.user
        ).prefetch_related("items").order_by("-created_at")

        return Response(OrderSerializer(orders, many=True).data)


class OrderDetailView(APIView):
    permission_classes = [IsAuthenticated, IsCustomer]

    def get(self, request, pk):
        order = get_object_or_404(
            Order.objects.prefetch_related("items"),
            pk=pk,
            customer=request.user,
        )
        return Response(OrderSerializer(order).data)

    @transaction.atomic
    def post(self, request, pk):
        # Lock the order while cancelling to avoid two concurrent updates.
        order = get_object_or_404(
            Order.objects.select_for_update(),
            pk=pk,
            customer=request.user,
        )

        if order.status != "placed":
            return Response(
                {"detail": "This order can no longer be cancelled"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        order.items.update(status="cancelled")
        order.refresh_from_db()

        return Response(OrderSerializer(order).data)
