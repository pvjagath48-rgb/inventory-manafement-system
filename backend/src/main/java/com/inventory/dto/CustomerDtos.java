package com.inventory.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class CustomerDtos {

    private CustomerDtos() {}

    public record CustomerRequest(
        @NotBlank(message = "Customer name is required")
        @Size(min = 2, max = 120)
        String name,

        @Email(message = "Please enter a valid email address")
        @Size(max = 120)
        String email,

        @NotBlank(message = "Phone number is required")
        @Size(min = 6, max = 25)
        String phone,

        @Size(max = 500)
        String address
    ) {}

    public record CustomerResponse(
        Long id,
        String name,
        String email,
        String phone,
        String address,
        Instant createdAt,
        Instant updatedAt
    ) {}
}
