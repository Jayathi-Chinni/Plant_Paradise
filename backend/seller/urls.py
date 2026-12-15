from django.urls import path
from .views import MyProductsView, ProductCreateView, ProductEditView, SellerOrdersView, DashboardView
urlpatterns = [
    path("products/", MyProductsView.as_view()),
    path("products/new/", ProductCreateView.as_view()),
    path("products/<int:pk>/", ProductEditView.as_view()),
    path("orders/", SellerOrdersView.as_view()),
    path("orders/<int:pk>/", SellerOrdersView.as_view()),
    path("dashboard/", DashboardView.as_view()),
]
