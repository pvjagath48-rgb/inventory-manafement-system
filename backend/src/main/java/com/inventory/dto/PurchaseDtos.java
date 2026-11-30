package com.inventory.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;

public final class PurchaseDtos {

    private PurchaseDtos() {}

    public record PurchaseItemRequest(
        @NotNull(message = "Product ID is required")
        Long productId,

        @NotNull(message = "Quantity is required")
        @Min(value = 1, message = "Quantity must be at least 1")
        Integer quantity,

        @NotNull(message = "Purchase price is required")
        @DecimalMin(value = "0.00", message = "Purchase price cannot be negative")
        BigDecimal unitPrice
    ) {}

    public record CreatePurchaseRequest(
        @NotNull(message = "Supplier is required")
        Long supplierId,

        LocalDateTime purchaseDate,

        @Size(max = 500)
        String notes,

        @NotEmpty(message = "At least one purchase item is required")
        @Valid
        List<PurchaseItemRequest> items
    ) {}

    public record PurchaseItemResponse(
        Long id,
        Long productId,
        String productName,
        String sku,
        Integer quantity,
        BigDecimal unitPrice,
        BigDecimal subtotal
    ) {}

    public record PurchaseResponse(
        Long id,
        String purchaseNumber,
        Long supplierId,
        String supplierName,
        String supplierCompanyName,
        String createdByUsername,
        LocalDateTime purchaseDate,
        BigDecimal totalAmount,
        String status,
        String notes,
        List<PurchaseItemResponse> items,
        Instant createdAt
    ) {}
}
