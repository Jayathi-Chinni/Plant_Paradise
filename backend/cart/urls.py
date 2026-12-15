from django.urls import path
from .views import CartView, AddCartItemView, CartItemView
urlpatterns = [path("", CartView.as_view()), path("add/", AddCartItemView.as_view()), path("items/<int:pk>/", CartItemView.as_view())]
