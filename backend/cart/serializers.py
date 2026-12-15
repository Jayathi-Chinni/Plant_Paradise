from rest_framework import serializers
from .models import Cart, CartItem
class CartItemSerializer(serializers.ModelSerializer):
    product_title = serializers.CharField(source="product.title", read_only=True)
    product_brand = serializers.CharField(source="product.brand", read_only=True)
    product_pot_size = serializers.IntegerField(source="product.pot_size", read_only=True)
    product_price = serializers.DecimalField(source="product.price", max_digits=10, decimal_places=2, read_only=True)
    product_image = serializers.URLField(source="product.imageUrl", read_only=True)
    class Meta:
        model = CartItem
        fields = ["id", "product", "product_title", "product_brand", "product_pot_size", "product_price", "product_image", "quantity"]
class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)
    total_items = serializers.SerializerMethodField()
    total_price = serializers.SerializerMethodField()
    class Meta:
        model = Cart
        fields = ["id", "items", "total_items", "total_price"]
    def get_total_items(self, obj): return sum(i.quantity for i in obj.items.all())
    def get_total_price(self, obj): return sum(i.quantity * i.product.price for i in obj.items.select_related("product"))
