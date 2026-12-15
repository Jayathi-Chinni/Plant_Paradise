from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    ProductViewSet,
    WishlistView,
    WishlistItemView,
    ProductReviewsView
)

router = DefaultRouter()
router.register("", ProductViewSet, basename="product")

urlpatterns = [
    path("wishlist/", WishlistView.as_view(), name="wishlist"),
    path("wishlist/<int:product_id>/", WishlistItemView.as_view(), name="wishlist-item"),
    path("<int:product_id>/reviews/", ProductReviewsView.as_view(), name="product-reviews"),
    path("", include(router.urls)),
]
