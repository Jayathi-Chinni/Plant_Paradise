
import csv
from pathlib import Path
from decimal import Decimal, InvalidOperation

from django.conf import settings
from django.core.management.base import BaseCommand
from django.core.exceptions import ValidationError

from users.models import User
from products.models import Product


class Command(BaseCommand):
    help = "Import and synchronize products from seller CSV files."

    SELLER_FILES = {
        "Jayathi": "seller1_products.csv",
        "Chinni": "seller2_products.csv",
    }

    REQUIRED_COLUMNS = [
        "id",
        "title",
        "brand",
        "sunlight",
        "pot_size",
        "category",
        "price",
        "imageUrl",
        "rating",
        "total_reviews",
        "availability",
        "is_rare",
        "description",
    ]

    def parse_boolean(self, value):
        value = str(value).strip().lower()

        if value in ["true", "yes", "1"]:
            return True

        if value in ["false", "no", "0"]:
            return False

        raise ValueError("Invalid is_rare value.")

    def parse_availability(self, value):
        value = str(value).strip().lower()

        choices = {
            "in_stock": "In Stock",
            "in stock": "In Stock",
            "out_of_stock": "Out of Stock",
            "out of stock": "Out of Stock",
        }

        if value not in choices:
            raise ValueError(f"Invalid availability: {value}")

        return choices[value]

    def handle(self, *args, **kwargs):
        data_folder = Path(settings.BASE_DIR) / "product_data"

        total_added = 0
        total_updated = 0
        total_errors = 0
        total_protected = 0

        for username, filename in self.SELLER_FILES.items():

            self.stdout.write(f"\nImporting products for {username}...")

            seller = User.objects.filter(
                username=username,
                user_type="seller"
            ).first()

            if not seller:
                self.stdout.write(
                    self.style.ERROR(
                        f"Seller account '{username}' not found."
                    )
                )
                total_errors += 1
                continue

            file_path = data_folder / filename

            if not file_path.exists():
                self.stdout.write(
                    self.style.ERROR(f"File not found: {file_path}")
                )
                total_errors += 1
                continue

            added = 0
            updated = 0
            errors = 0
            protected = 0

            with open(
                file_path,
                "r",
                encoding="utf-8-sig",
                newline=""
            ) as file:

                reader = csv.DictReader(file)

                if not reader.fieldnames or not all(
                    column in reader.fieldnames
                    for column in self.REQUIRED_COLUMNS
                ):
                    self.stdout.write(
                        self.style.ERROR(
                            f"Incorrect CSV columns in {filename}."
                        )
                    )
                    total_errors += 1
                    continue

                for row_number, row in enumerate(reader, start=2):

                    try:
                        csv_id = (row.get("id") or "").strip()
                        title = (row.get("title") or "").strip()

                        if not csv_id or not title:
                            raise ValueError(
                                "CSV ID and title cannot be empty."
                            )

                        csv_values = {
                            "title": title,
                            "brand": (row.get("brand") or "").strip(),
                            "sunlight": (
                                row.get("sunlight") or ""
                            ).strip(),
                            "pot_size": int(row.get("pot_size")),
                            "category": (
                                row.get("category") or ""
                            ).strip(),
                            "price": Decimal(row.get("price")),
                            "imageUrl": (
                                row.get("imageUrl") or ""
                            ).strip(),
                            "rating": Decimal(row.get("rating")),
                            "total_reviews": int(
                                row.get("total_reviews")
                            ),
                            "availability": self.parse_availability(
                                row.get("availability")
                            ),
                            "is_rare": self.parse_boolean(
                                row.get("is_rare")
                            ),
                            "description": (
                                row.get("description") or ""
                            ).strip(),
                        }

                        product = Product.objects.filter(
                            external_id=csv_id
                        ).first()

                        is_new = False

                        if product:

                            if product.seller_id != seller.id:
                                raise ValueError(
                                    f"CSV ID {csv_id} belongs to another seller."
                                )

                        else:

                            existing_products = Product.objects.filter(
                                seller=seller,
                                title=title,
                                external_id__isnull=True
                            )

                            if existing_products.count() > 1:
                                raise ValueError(
                                    f"Multiple products match title: {title}. "
                                    "Manual mapping is required."
                                )

                            product = existing_products.first()

                            if product:
                                product.external_id = csv_id

                            else:
                                product = Product(
                                    external_id=csv_id,
                                    seller=seller
                                )
                                is_new = True

                        # Fields manually edited through the application.
                        manual_fields = set(
                            product.manually_edited_fields or []
                        )

                        # Update only fields that are not manually protected.
                        for field, value in csv_values.items():

                            if field in manual_fields:
                                protected += 1
                                continue

                            setattr(product, field, value)

                        product.full_clean()
                        product.save()

                        if is_new:
                            added += 1
                        else:
                            updated += 1

                    except (
                        ValueError,
                        InvalidOperation,
                        ValidationError,
                        TypeError
                    ) as error:

                        errors += 1

                        self.stdout.write(
                            self.style.ERROR(
                                f"Row {row_number} in {filename}: {error}"
                            )
                        )

            total_added += added
            total_updated += updated
            total_errors += errors
            total_protected += protected

            self.stdout.write(
                self.style.SUCCESS(
                    f"{username}: {added} added, "
                    f"{updated} updated, {errors} errors, "
                    f"{protected} protected field values."
                )
            )

        self.stdout.write("\nImport summary:")
        self.stdout.write(f"Added: {total_added}")
        self.stdout.write(f"Updated: {total_updated}")
        self.stdout.write(f"Errors: {total_errors}")
        self.stdout.write(f"Protected field values: {total_protected}")

        self.stdout.write(
            self.style.SUCCESS(
                "\nProduct synchronization completed."
            )
        )
