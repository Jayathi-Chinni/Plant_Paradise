from django.conf import settings
from django.db import models
class Product(models.Model):
    external_id = models.CharField(
    max_length=20,
    unique=True,
    null=True,
    blank=True
    )
    manually_edited_fields = models.JSONField(
    default=list,
    blank=True
    )
    CATEGORIES = [
        ("Indoor Plants", "Indoor Plants"), ("Outdoor Plants", "Outdoor Plants"),
        ("Succulents & Cacti", "Succulents & Cacti"), ("Flowering Plants", "Flowering Plants"),
        ("Aquatic Plants", "Aquatic Plants"),
    ]
    SUNLIGHT = [("Full Sun", "Full Sun"), ("Partial Shade", "Partial Shade"), ("Low Light", "Low Light")]
    AVAILABILITY = [("In Stock", "In Stock"), ("Out of Stock", "Out of Stock")]
    title = models.CharField(max_length=150)
    brand = models.CharField(max_length=120)
    sunlight = models.CharField(max_length=30, choices=SUNLIGHT)
    pot_size = models.PositiveIntegerField()
    category = models.CharField(max_length=40, choices=CATEGORIES)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    imageUrl = models.URLField(max_length=500)
    rating = models.DecimalField(max_digits=2, decimal_places=1, default=4.0)
    total_reviews = models.PositiveIntegerField(default=0)
    availability = models.CharField(max_length=20, choices=AVAILABILITY, default="In Stock")
    is_rare = models.BooleanField(default=False)
    description = models.TextField(blank=True)
    seller = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="plants")
    created_at = models.DateTimeField(auto_now_add=True)
    def __str__(self): return self.title


class WishlistItem(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="wishlist_items")
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="wishlisted_by")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["user", "product"], name="unique_user_wishlist_product")
        ]
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user} - {self.product}"


class ProductReview(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="plant_reviews")
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="customer_reviews")
    rating = models.PositiveSmallIntegerField()
    comment = models.TextField(max_length=1500)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["user", "product"], name="one_review_per_user_product")
        ]
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.product.title} - {self.rating}/5"
