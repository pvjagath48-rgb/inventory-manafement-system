package com.inventory.dto;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;

public final class ProductDtos {

    private ProductDtos() {}

    public record ProductRequest(
        @NotBlank(message = "Product name is required")
        @Size(min = 2, max = 150)
        String name,

        @NotBlank(message = "SKU is required")
        @Size(min = 2, max = 64)
        String sku,

        @Size(max = 64)
        String barcode,

        @NotNull(message = "Category is required")
        Long categoryId,

        @NotNull(message = "Supplier is required")
        Long supplierId,

        @NotNull(message = "Purchase price is required")
        @DecimalMin(value = "0.00", message = "Purchase price must be 0 or greater")
        BigDecimal purchasePrice,

        @NotNull(message = "Selling price is required")
        @DecimalMin(value = "0.00", message = "Selling price must be 0 or greater")
        BigDecimal sellingPrice,

        @NotNull(message = "Quantity is required")
        @Min(value = 0, message = "Quantity cannot be negative")
        Integer quantity,

        @NotNull(message = "Minimum stock level is required")
        @Min(value = 0, message = "Minimum stock level cannot be negative")
        Integer minStockLevel,

        String description,

        @Size(max = 500)
        String imageUrl,

        Boolean active
    ) {}

    public record ProductResponse(
        Long id,
        String name,
        String sku,
        String barcode,
        Long categoryId,
        String categoryName,
        Long supplierId,
        String supplierCompanyName,
        BigDecimal purchasePrice,
        BigDecimal sellingPrice,
        Integer quantity,
        Integer minStockLevel,
        String stockStatus,
        String description,
        String imageUrl,
        boolean active,
        Instant createdAt,
        Instant updatedAt
    ) {}
}
