from rest_framework import serializers
from .models import Order, OrderItem
class OrderItemSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source="order.order_number", read_only=True)
    customer_name = serializers.CharField(source="order.full_name", read_only=True)
    customer_phone = serializers.CharField(source="order.phone", read_only=True)
    order_created_at = serializers.DateTimeField(source="order.created_at", read_only=True)
    delivery_address = serializers.SerializerMethodField()

    def get_delivery_address(self, obj):
        order = obj.order
        return f"{order.address}, {order.city}, {order.state} - {order.pincode}"

    class Meta:
        model = OrderItem
        fields = ["id","product","seller","product_title","product_brand","pot_size","image_url","unit_price","quantity","status", "order_number", "customer_name", "customer_phone", "order_created_at", "delivery_address"]
class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    total = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    status = serializers.CharField(read_only=True)
    class Meta:
        model = Order
        fields = ["id","order_number","payment_method","drop_off","full_name","phone","address","city","state","pincode","created_at","is_paid","total","status","items"]
