from django.conf import settings
from django.db import models
from products.models import Product
class Order(models.Model):
    STATUS = [("placed","Placed"),("shipped","Shipped"),("delivered","Delivered"),("cancelled","Cancelled")]
    PAYMENT = [("COD","Cash on Delivery"),("CARD","Card")]
    DROPOFF = [("HAND_TO_ME","Hand it to me"),("LEAVE_AT_DOOR","Leave at the door")]
    customer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="orders")
    order_number = models.CharField(max_length=24, unique=True)
    payment_method = models.CharField(max_length=10, choices=PAYMENT)
    drop_off = models.CharField(max_length=20, choices=DROPOFF)
    full_name = models.CharField(max_length=120)
    phone = models.CharField(max_length=20)
    address = models.CharField(max_length=255)
    city = models.CharField(max_length=80)
    state = models.CharField(max_length=80)
    pincode = models.CharField(max_length=10)
    created_at = models.DateTimeField(auto_now_add=True)
    is_paid = models.BooleanField(default=False)
    @property
    def total(self): return sum(item.quantity * item.unit_price for item in self.items.all())
    @property
    def status(self):
        statuses = list(self.items.values_list("status", flat=True))
        if not statuses: return "cancelled"
        if all(s == "cancelled" for s in statuses): return "cancelled"
        if all(s == "delivered" for s in statuses): return "delivered"
        if any(s == "shipped" for s in statuses): return "shipped"
        return "placed"
class OrderItem(models.Model):
    STATUS = Order.STATUS
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, null=True, blank=True, on_delete=models.SET_NULL)
    seller = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="sold_items")
    product_title = models.CharField(max_length=150)
    product_brand = models.CharField(max_length=120)
    pot_size = models.PositiveIntegerField()
    image_url = models.URLField()
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    quantity = models.PositiveIntegerField()
    status = models.CharField(max_length=20, choices=STATUS, default="placed")


class CustomerAddress(models.Model):
    customer = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="saved_delivery_address")
    full_name = models.CharField(max_length=120)
    phone = models.CharField(max_length=20)
    address = models.CharField(max_length=255)
    city = models.CharField(max_length=80)
    state = models.CharField(max_length=80)
    pincode = models.CharField(max_length=10)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.full_name} - {self.city}"
