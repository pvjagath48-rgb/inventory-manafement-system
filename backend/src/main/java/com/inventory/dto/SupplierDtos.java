package com.inventory.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class SupplierDtos {

    private SupplierDtos() {}

    public record SupplierRequest(
        @NotBlank(message = "Supplier contact name is required")
        @Size(min = 2, max = 120)
        String supplierName,

        @NotBlank(message = "Company name is required")
        @Size(min = 2, max = 150)
        String companyName,

        @NotBlank(message = "Email is required")
        @Email(message = "Please enter a valid email address")
        @Size(max = 120)
        String email,

        @NotBlank(message = "Phone number is required")
        @Size(min = 6, max = 25)
        String phone,

        @NotBlank(message = "Address is required")
        @Size(min = 5, max = 500)
        String address,

        @Size(max = 30)
        String gstNumber
    ) {}

    public record SupplierResponse(
        Long id,
        String supplierName,
        String companyName,
        String email,
        String phone,
        String address,
        String gstNumber,
        Instant createdAt,
        Instant updatedAt
    ) {}
}
