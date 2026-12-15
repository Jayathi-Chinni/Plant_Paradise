from django.urls import path
from .views import CheckoutView, MyOrdersView, OrderDetailView, SavedAddressView
urlpatterns = [
    path("saved-address/", SavedAddressView.as_view()),
    path("checkout/", CheckoutView.as_view()),
    path("", MyOrdersView.as_view()),
    path("<int:pk>/", OrderDetailView.as_view()),
    path("<int:pk>/cancel/", OrderDetailView.as_view()),
]
