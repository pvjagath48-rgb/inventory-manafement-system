package com.inventory.controller;

import com.inventory.dto.ApiResponse;
import com.inventory.dto.PageResponse;
import com.inventory.dto.SaleDtos.*;
import com.inventory.service.SaleService;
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
@RequestMapping("/api/sales")
public class SaleController {

    private final SaleService saleService;

    public SaleController(SaleService saleService) {
        this.saleService = saleService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<SaleResponse>>> listSales(
        @RequestParam(required = false) String search,
        @RequestParam(required = false) Long customerId,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "10") int size,
        @RequestParam(defaultValue = "saleDate") String sortBy,
        @RequestParam(defaultValue = "desc") String sortDir
    ) {
        LocalDateTime start = startDate != null ? startDate.atStartOfDay() : null;
        LocalDateTime end = endDate != null ? endDate.plusDays(1).atStartOfDay().minusNanos(1) : null;
        return ResponseEntity.ok(ApiResponse.ok(
            saleService.getSales(search, customerId, start, end, page, size, sortBy, sortDir)
        ));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<SaleResponse>> getSale(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(saleService.getSaleById(id)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<SaleResponse>> createSale(
        @Valid @RequestBody CreateSaleRequest request,
        @AuthenticationPrincipal UserDetails userDetails
    ) {
        String username = userDetails != null ? userDetails.getUsername() : null;
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(ApiResponse.ok("Sale invoice created and stock updated successfully", saleService.createSale(request, username)));
    }
}
