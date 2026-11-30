package com.inventory.dto;

import java.math.BigDecimal;
import java.util.List;

public final class ReportDtos {

    private ReportDtos() {}

    public record SalesReportResponse(
        String period,
        long totalOrders,
        BigDecimal totalSubtotal,
        BigDecimal totalDiscount,
        BigDecimal totalTax,
        BigDecimal totalRevenue,
        List<SaleDtos.SaleResponse> sales
    ) {}

    public record PurchaseReportResponse(
        long totalOrders,
        BigDecimal totalSpent,
        List<PurchaseDtos.PurchaseResponse> purchases
    ) {}

    public record InventoryReportResponse(
        InventoryDtos.InventorySummaryResponse summary,
        List<InventoryDtos.InventoryItemResponse> items
    ) {}

    public record RevenueReportPoint(
        String periodLabel,
        BigDecimal salesRevenue,
        BigDecimal purchaseCost,
        BigDecimal netCashflow,
        long salesOrders,
        long purchaseOrders
    ) {}

    public record RevenueReportResponse(
        BigDecimal totalRevenue,
        BigDecimal totalPurchaseCost,
        BigDecimal netCashflow,
        BigDecimal inventoryAssetValue,
        List<RevenueReportPoint> breakdown
    ) {}

    public record SupplierReportRow(
        Long supplierId,
        String companyName,
        String supplierName,
        String email,
        String phone,
        long productCount,
        long purchaseOrders,
        BigDecimal totalPurchasedAmount
    ) {}

    public record CustomerReportRow(
        Long customerId,
        String name,
        String email,
        String phone,
        long totalOrders,
        BigDecimal totalSpent
    ) {}
}
