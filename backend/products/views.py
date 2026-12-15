from django.shortcuts import get_object_or_404
from rest_framework import status, serializers
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from users.permissions import IsCustomer
from .models import Product, WishlistItem, ProductReview
from .serializers import ProductSerializer
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import SearchFilter, OrderingFilter
from rest_framework.exceptions import PermissionDenied, NotAuthenticated
from rest_framework import viewsets
from .permissions import ProductAccessPermission


class WishlistView(APIView):
    permission_classes = [IsAuthenticated, IsCustomer]

    def get(self, request):
        products = Product.objects.filter(
            wishlisted_by__user=request.user
        ).select_related("seller")
        return Response(ProductSerializer(products, many=True).data)

    def post(self, request):
        product = get_object_or_404(Product, pk=request.data.get("product"))
        item, created = WishlistItem.objects.get_or_create(
            user=request.user, product=product
        )
        return Response(
            {"detail": "Added to wishlist." if created else "Already in wishlist.",
             "product": product.id},
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK
        )

class ProductViewSet(viewsets.ModelViewSet):
    serializer_class = ProductSerializer
    permission_classes = [ProductAccessPermission]

    filter_backends = [
        DjangoFilterBackend,
        SearchFilter,
        OrderingFilter
    ]

    filterset_fields = ["category", "brand"]
    search_fields = ["title", "brand"]
    ordering_fields = ["price", "title", "rating"]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [AllowAny()]

        return [
            IsAuthenticated(),
            ProductAccessPermission()
        ]

    def get_queryset(self):
        qs = Product.objects.select_related("seller").all()

        rare = self.request.query_params.get("is_rare")

        if rare == "true":
            if not self.request.user.is_authenticated:
                raise NotAuthenticated(
                    "Please log in to view Rare Species plants."
                )

            qs = qs.filter(is_rare=True)

        elif not self.request.user.is_authenticated:
            qs = qs.filter(is_rare=False)

        rating = self.request.query_params.get("rating")

        if rating:
            try:
                qs = qs.filter(rating__gte=float(rating))
            except ValueError:
                pass

        min_price = self.request.query_params.get("min_price")

        if min_price:
            try:
                qs = qs.filter(price__gte=float(min_price))
            except ValueError:
                pass

        max_price = self.request.query_params.get("max_price")

        if max_price:
            try:
                qs = qs.filter(price__lte=float(max_price))
            except ValueError:
                pass

        return qs

    def perform_create(self, serializer):
        if self.request.user.user_type != "seller":
            raise PermissionDenied("Only sellers can add plants.")

        serializer.save(seller=self.request.user)

    def perform_update(self, serializer):
        if self.request.user.user_type != "seller":
            raise PermissionDenied("Only sellers can edit plants.")

        serializer.save()

class WishlistItemView(APIView):
    permission_classes = [IsAuthenticated, IsCustomer]

    def delete(self, request, product_id):
        item = get_object_or_404(
            WishlistItem, user=request.user, product_id=product_id
        )
        item.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ProductReviewSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)

    class Meta:
        model = ProductReview
        fields = ["id", "username", "rating", "comment", "created_at", "updated_at"]
        read_only_fields = ["id", "username", "created_at", "updated_at"]

    def validate_rating(self, value):
        if value < 1 or value > 5:
            raise serializers.ValidationError("Rating must be between 1 and 5.")
        return value

    def validate_comment(self, value):
        value = value.strip()
        if len(value) < 5:
            raise serializers.ValidationError("Please write at least 5 characters.")
        return value


class ProductReviewsView(APIView):
    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAuthenticated(), IsCustomer()]
        return [AllowAny()]

    def get(self, request, product_id):
        product = get_object_or_404(Product, pk=product_id)
        reviews = ProductReview.objects.filter(product=product).select_related("user")
        return Response(ProductReviewSerializer(reviews, many=True).data)

    def post(self, request, product_id):
        product = get_object_or_404(Product, pk=product_id)
        serializer = ProductReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        previous = ProductReview.objects.filter(
            user=request.user, product=product
        ).first()
        new_rating = serializer.validated_data["rating"]
        review, created = ProductReview.objects.update_or_create(
            user=request.user,
            product=product,
            defaults={
                "rating": new_rating,
                "comment": serializer.validated_data["comment"],
            },
        )

        # Keep the CSV-provided rating baseline and fold customer reviews into it.
        old_count = int(product.total_reviews or 0)
        old_average = float(product.rating or 0)
        if created:
            new_count = old_count + 1
            new_average = (
                (old_average * old_count + new_rating) / new_count
                if new_count else new_rating
            )
        else:
            new_count = max(old_count, 1)
            previous_rating = previous.rating if previous else new_rating
            new_average = (
                (old_average * new_count - previous_rating + new_rating) / new_count
            )

        product.rating = round(new_average, 1)
        product.total_reviews = new_count
        product.save(update_fields=["rating", "total_reviews"])
        return Response(
            ProductReviewSerializer(review).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK
        )
