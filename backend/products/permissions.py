from rest_framework.permissions import BasePermission, SAFE_METHODS
class ProductAccessPermission(BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True
        return request.user.is_authenticated and request.user.user_type == "seller" and obj.seller_id == request.user.id
