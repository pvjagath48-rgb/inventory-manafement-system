package com.inventory.controller;

import com.inventory.dto.ApiResponse;
import com.inventory.dto.PageResponse;
import com.inventory.dto.UserDtos.*;
import com.inventory.service.UserService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/users")
@PreAuthorize("hasRole('ADMIN')")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<UserSummaryResponse>>> listUsers(
        @RequestParam(required = false) String search,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "10") int size,
        @RequestParam(defaultValue = "id") String sortBy,
        @RequestParam(defaultValue = "asc") String sortDir
    ) {
        return ResponseEntity.ok(ApiResponse.ok(userService.getUsers(search, page, size, sortBy, sortDir)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<UserSummaryResponse>> getUser(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(userService.getUserById(id)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<UserSummaryResponse>> createUser(@Valid @RequestBody CreateUserRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.ok("User created successfully", userService.createUser(request)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<UserSummaryResponse>> updateUser(
        @PathVariable Long id,
        @Valid @RequestBody UpdateUserRequest request,
        @AuthenticationPrincipal UserDetails currentUser
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
            "User updated successfully",
            userService.updateUser(id, request, currentUser.getUsername())
        ));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<UserSummaryResponse>> updateStatus(
        @PathVariable Long id,
        @RequestBody UserStatusRequest request,
        @AuthenticationPrincipal UserDetails currentUser
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
            "User status updated",
            userService.updateUserStatus(id, request.active(), currentUser.getUsername())
        ));
    }
}
