package com.inventory.dto;

import com.inventory.entity.PaymentMethod;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;

public final class SaleDtos {

    private SaleDtos() {}

    public record SaleItemRequest(
        @NotNull(message = "Product ID is required")
        Long productId,

        @NotNull(message = "Quantity is required")
        @Min(value = 1, message = "Quantity must be at least 1")
        Integer quantity,

        @DecimalMin(value = "0.00", message = "Unit price cannot be negative")
        BigDecimal unitPrice
    ) {}

    public record CreateSaleRequest(
        @NotNull(message = "Customer is required")
        Long customerId,

        LocalDateTime saleDate,

        @DecimalMin(value = "0.00", message = "Discount percent cannot be negative")
        @DecimalMax(value = "100.00", message = "Discount percent cannot exceed 100")
        BigDecimal discountPercent,

        @DecimalMin(value = "0.00", message = "Tax percent cannot be negative")
        @DecimalMax(value = "100.00", message = "Tax percent cannot exceed 100")
        BigDecimal taxPercent,

        PaymentMethod paymentMethod,

        @Size(max = 500)
        String notes,

        @NotEmpty(message = "At least one product item is required")
        @Valid
        List<SaleItemRequest> items
    ) {}

    public record SaleItemResponse(
        Long id,
        Long productId,
        String productName,
        String sku,
        Integer quantity,
        BigDecimal unitPrice,
        BigDecimal subtotal
    ) {}

    public record SaleResponse(
        Long id,
        String invoiceNumber,
        Long customerId,
        String customerName,
        String customerPhone,
        String customerEmail,
        String customerAddress,
        String createdByUsername,
        LocalDateTime saleDate,
        BigDecimal subtotal,
        BigDecimal discountPercent,
        BigDecimal discountAmount,
        BigDecimal taxPercent,
        BigDecimal taxAmount,
        BigDecimal grandTotal,
        String paymentMethod,
        String status,
        String notes,
        List<SaleItemResponse> items,
        Instant createdAt
    ) {}
}
