package com.inventory.dto;

import java.math.BigDecimal;
import java.util.List;

public final class DashboardDtos {

    private DashboardDtos() {}

    public record DashboardSummaryResponse(
        long totalProducts,
        long totalCategories,
        long totalSuppliers,
        long totalCustomers,
        long totalSales,
        long totalPurchases,
        BigDecimal totalRevenue,
        BigDecimal totalPurchaseCost,
        BigDecimal totalStockValue,
        long lowStockProducts,
        long outOfStockProducts
    ) {}

    public record SalesChartPoint(
        String label,
        BigDecimal salesRevenue,
        BigDecimal purchaseCost,
        long salesCount
    ) {}

    public record SalesChartResponse(
        List<SalesChartPoint> dailyOverview,
        List<SalesChartPoint> monthlyRevenue
    ) {}

    public record TopProductResponse(
        Long productId,
        String productName,
        String sku,
        long totalQuantitySold,
        BigDecimal totalRevenue
    ) {}

    public record RecentTransactionsResponse(
        List<SaleDtos.SaleResponse> recentSales,
        List<PurchaseDtos.PurchaseResponse> recentPurchases,
        List<ProductDtos.ProductResponse> lowStockAlerts
    ) {}
}
