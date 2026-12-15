
from rest_framework import serializers
from .models import Product


class ProductSerializer(serializers.ModelSerializer):

    class Meta:
        model = Product
        fields = "__all__"

        read_only_fields = [
            "id",
            "seller",
            "external_id",
            "rating",
            "total_reviews",
            "created_at",
            "manually_edited_fields",
        ]

    def update(self, instance, validated_data):
        # Identify fields manually changed by the seller.
        changed_fields = []

        for field, new_value in validated_data.items():
            old_value = getattr(instance, field)

            if old_value != new_value:
                changed_fields.append(field)

        # Preserve previously recorded manual edits.
        existing_manual_fields = set(
            instance.manually_edited_fields or []
        )

        existing_manual_fields.update(changed_fields)

        instance.manually_edited_fields = sorted(
            existing_manual_fields
        )

        # Save the updated product and its manual edit history.
        for field, value in validated_data.items():
            setattr(instance, field, value)

        instance.save()

        return instance
