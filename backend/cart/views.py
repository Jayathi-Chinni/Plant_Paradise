from django.shortcuts import get_object_or_404
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from .models import Cart, CartItem
from .serializers import CartSerializer
from products.models import Product
from users.permissions import IsCustomer
class CartView(APIView):
    permission_classes = [IsAuthenticated, IsCustomer]
    def get_cart(self, user): return Cart.objects.get_or_create(user=user)[0]
    def get(self, request): return Response(CartSerializer(self.get_cart(request.user)).data)
class AddCartItemView(CartView):
    def post(self, request):
        product = get_object_or_404(Product, pk=request.data.get("product"), availability="In Stock")
        if product.is_rare and not request.user.is_authenticated: return Response({"detail":"Login required"}, status=401)
        cart = self.get_cart(request.user)
        item, created = CartItem.objects.get_or_create(cart=cart, product=product)
        if not created: item.quantity += int(request.data.get("quantity", 1))
        else: item.quantity = max(1, int(request.data.get("quantity", 1)))
        item.save()
        return Response(CartSerializer(cart).data, status=201)
class CartItemView(CartView):
    def patch(self, request, pk):
        item = get_object_or_404(CartItem, pk=pk, cart__user=request.user)
        quantity = int(request.data.get("quantity", 1))
        if quantity < 1: return Response({"detail":"Quantity must be at least 1"}, status=400)
        item.quantity = quantity; item.save()
        return Response(CartSerializer(item.cart).data)
    def delete(self, request, pk):
        item = get_object_or_404(CartItem, pk=pk, cart__user=request.user)
        cart = item.cart; item.delete()
        return Response(CartSerializer(cart).data)
