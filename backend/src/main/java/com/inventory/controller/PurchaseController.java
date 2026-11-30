package com.inventory.controller;

import com.inventory.dto.ApiResponse;
import com.inventory.dto.PageResponse;
import com.inventory.dto.PurchaseDtos.*;
import com.inventory.service.PurchaseService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/purchases")
public class PurchaseController {

    private final PurchaseService purchaseService;

    public PurchaseController(PurchaseService purchaseService) {
        this.purchaseService = purchaseService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<PurchaseResponse>>> listPurchases(
        @RequestParam(required = false) String search,
        @RequestParam(required = false) Long supplierId,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "10") int size,
        @RequestParam(defaultValue = "purchaseDate") String sortBy,
        @RequestParam(defaultValue = "desc") String sortDir
    ) {
        LocalDateTime start = startDate != null ? startDate.atStartOfDay() : null;
        LocalDateTime end = endDate != null ? endDate.plusDays(1).atStartOfDay().minusNanos(1) : null;
        return ResponseEntity.ok(ApiResponse.ok(
            purchaseService.getPurchases(search, supplierId, start, end, page, size, sortBy, sortDir)
        ));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<PurchaseResponse>> getPurchase(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(purchaseService.getPurchaseById(id)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<PurchaseResponse>> createPurchase(
        @Valid @RequestBody CreatePurchaseRequest request,
        @AuthenticationPrincipal UserDetails userDetails
    ) {
        String username = userDetails != null ? userDetails.getUsername() : null;
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.ok("Purchase recorded and stock updated successfully", purchaseService.createPurchase(request, username)));
    }
}
