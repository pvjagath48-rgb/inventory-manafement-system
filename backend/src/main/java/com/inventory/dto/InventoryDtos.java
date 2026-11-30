package com.inventory.dto;

import com.inventory.entity.MovementType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;

public final class InventoryDtos {

    private InventoryDtos() {}

    public record StockAdjustmentRequest(
        @NotNull(message = "Product ID is required")
        Long productId,

        @NotNull(message = "Quantity change is required")
        Integer quantityChange,

        @NotBlank(message = "Reason for adjustment is required")
        @Size(max = 255)
        String reason
    ) {}

    public record StockMovementResponse(
        Long id,
        Long productId,
        String productName,
        String sku,
        MovementType movementType,
        Integer quantityChange,
        Integer previousStock,
        Integer newStock,
        String referenceType,
        Long referenceId,
        String reason,
        String performedByUsername,
        Instant createdAt
    ) {}

    public record InventoryItemResponse(
        Long productId,
        String productName,
        String sku,
        String categoryName,
        String supplierCompanyName,
        Integer quantity,
        Integer minStockLevel,
        String stockStatus,
        BigDecimal purchasePrice,
        BigDecimal sellingPrice,
        BigDecimal costValuation,
        BigDecimal retailValuation
    ) {}

    public record InventorySummaryResponse(
        long totalProducts,
        long totalUnitsInStock,
        long lowStockCount,
        long outOfStockCount,
        BigDecimal totalCostValuation,
        BigDecimal totalRetailValuation
    ) {}
}
