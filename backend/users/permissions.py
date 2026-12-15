
from rest_framework.permissions import BasePermission


class IsCustomer(BasePermission):
    message = "Customer account required."

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.user_type == "customer"
        )
