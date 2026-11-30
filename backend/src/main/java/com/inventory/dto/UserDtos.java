package com.inventory.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.Set;

public final class UserDtos {

    private UserDtos() {}

    public record CreateUserRequest(
        @NotBlank(message = "Username is required")
        @Size(min = 3, max = 50)
        String username,

        @NotBlank(message = "Email is required")
        @Email(message = "Valid email is required")
        @Size(max = 120)
        String email,

        @NotBlank(message = "Full name is required")
        @Size(min = 2, max = 100)
        String fullName,

        @Size(max = 25)
        String phone,

        @NotBlank(message = "Password is required")
        @Size(min = 8, max = 100)
        String password,

        @NotEmpty(message = "At least one role is required")
        Set<String> roles,

        Boolean active
    ) {}

    public record UpdateUserRequest(
        @NotBlank(message = "Email is required")
        @Email(message = "Valid email is required")
        @Size(max = 120)
        String email,

        @NotBlank(message = "Full name is required")
        @Size(min = 2, max = 100)
        String fullName,

        @Size(max = 25)
        String phone,

        @Size(min = 8, max = 100, message = "Password must be at least 8 characters")
        String password,

        @NotEmpty(message = "At least one role is required")
        Set<String> roles,

        Boolean active
    ) {}

    public record UserStatusRequest(
        boolean active
    ) {}

    public record UserSummaryResponse(
        Long id,
        String username,
        String email,
        String fullName,
        String phone,
        boolean active,
        Set<String> roles,
        Instant createdAt,
        Instant updatedAt
    ) {}
}
