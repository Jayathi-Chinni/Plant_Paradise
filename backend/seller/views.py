from django.shortcuts import get_object_or_404
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from django.db.models import Sum, Count
from django.utils import timezone
from datetime import timedelta
from products.models import Product
from products.serializers import ProductSerializer
from orders.models import OrderItem
from orders.serializers import OrderItemSerializer
class SellerOnly(APIView):
    permission_classes = [IsAuthenticated]
    def check_seller(self, request):
        if request.user.user_type != "seller": return Response({"detail":"Seller account required"}, status=403)
        return None
class MyProductsView(SellerOnly):
    def get(self, request):
        error=self.check_seller(request)
        if error:return error
        qs=Product.objects.filter(seller=request.user).order_by("-id")
        q=request.query_params.get("search")
        if q: qs=qs.filter(title__icontains=q)
        return Response(ProductSerializer(qs, many=True).data)
class ProductCreateView(SellerOnly):
    def post(self, request):
        error=self.check_seller(request)
        if error:return error
        serializer=ProductSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(seller=request.user)
        return Response(serializer.data,status=201)
class ProductEditView(SellerOnly):
    def patch(self, request, pk):
        error=self.check_seller(request)
        if error:return error
        product=get_object_or_404(Product,pk=pk,seller=request.user)
        serializer=ProductSerializer(product,data=request.data,partial=True)
        serializer.is_valid(raise_exception=True);serializer.save()
        return Response(serializer.data)
    def delete(self, request, pk):
        error=self.check_seller(request)
        if error:return error
        product=get_object_or_404(Product,pk=pk,seller=request.user)
        product.delete()
        return Response(status=204)
class SellerOrdersView(SellerOnly):
    def get(self,request):
        error=self.check_seller(request)
        if error:return error
        rows=OrderItem.objects.filter(seller=request.user).select_related("order", "order__customer").order_by("-order__created_at")
        return Response(OrderItemSerializer(rows,many=True).data)
    def patch(self,request,pk):
        error=self.check_seller(request)
        if error:return error
        row=get_object_or_404(OrderItem,pk=pk,seller=request.user)
        transitions={"placed":"shipped","shipped":"delivered"}
        row.status=transitions.get(row.status,row.status);row.save()
        return Response(OrderItemSerializer(row).data)
class DashboardView(SellerOnly):
    def get(self,request):
        error=self.check_seller(request)
        if error:return error
        rows=OrderItem.objects.filter(seller=request.user)
        last_week=timezone.now()-timedelta(days=6)
        daily=[]
        for offset in range(6,-1,-1):
            day=(timezone.now()-timedelta(days=offset)).date()
            amount=rows.filter(order__created_at__date=day).aggregate(total=Sum("unit_price"))["total"] or 0
            daily.append({"date":str(day),"sales":float(amount)})
        return Response({
            "total_products":Product.objects.filter(seller=request.user).count(),
            "total_orders":rows.values("order").distinct().count(),
            "total_sales":float(rows.aggregate(total=Sum("unit_price"))["total"] or 0),
            "pending_items":rows.exclude(status__in=["delivered","cancelled"]).count(),
            "last_seven_days":daily,
            "top_plants":list(rows.values("product_title").annotate(units=Sum("quantity")).order_by("-units")[:5]),
            "items_by_status":list(rows.values("status").annotate(count=Count("id"))),
        })
