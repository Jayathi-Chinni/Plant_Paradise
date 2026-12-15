from django.core.management.base import BaseCommand
from users.models import User
from products.models import Product
from orders.models import Order, OrderItem
from django.utils import timezone
from datetime import timedelta
from decimal import Decimal
import uuid
class Command(BaseCommand):
    help = "Create demo seller, customer and 54 sample plants."
    def handle(self, *args, **kwargs):
        seller,_=User.objects.get_or_create(username="Priya",defaults={"user_type":"seller"})
        seller.user_type="seller";seller.set_password("secret123");seller.save()
        customer,_=User.objects.get_or_create(username="Arjun",defaults={"user_type":"customer"})
        customer.set_password("secret123");customer.save()
        names=[
          ("Snake Plant","LeafLine","Indoor Plants","Low Light",6,349),
          ("Peace Lily","GreenRoots","Indoor Plants","Partial Shade",6,599),
          ("Aloe Vera","DesertBloom","Succulents & Cacti","Full Sun",5,249),
          ("Jade Plant","DesertBloom","Succulents & Cacti","Full Sun",4,299),
          ("Areca Palm","LeafLine","Indoor Plants","Partial Shade",8,799),
          ("Rose","BloomWorks","Flowering Plants","Full Sun",6,399),
          ("Money Plant","GreenRoots","Indoor Plants","Low Light",6,199),
          ("Monstera Deliciosa","LeafLine","Indoor Plants","Partial Shade",8,1299),
        ]
        categories=["Indoor Plants","Outdoor Plants","Succulents & Cacti","Flowering Plants"]
        sunlight=["Full Sun","Partial Shade","Low Light"]
        for i in range(54):
            name,brand,cat,light,pot,price=names[i%len(names)]
            title=name if i<len(names) else f"{name} {i+1}"
            Product.objects.get_or_create(title=title,seller=seller,defaults={
                "brand":brand,"category":cat if i%4 else categories[i%4],"sunlight":sunlight[i%3],
                "pot_size":pot,"price":Decimal(str(price+i*7)),
                "imageUrl":f"https://picsum.photos/seed/plant{i+1}/500/500",
                "rating":Decimal(str(round(3.8+(i%12)/10,1))),"total_reviews":20+i*3,
                "availability":"In Stock","is_rare":i in [8,10,17,19,41,49],
                "description":f"A beautiful {title} to bring natural freshness to your space."
            })
        self.stdout.write(self.style.SUCCESS("Demo accounts and plant catalogue are ready."))
