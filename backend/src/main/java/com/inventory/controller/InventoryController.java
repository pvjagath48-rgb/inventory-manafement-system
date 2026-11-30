package com.inventory.controller;

import com.inventory.dto.ApiResponse;
import com.inventory.dto.InventoryDtos.*;
import com.inventory.dto.PageResponse;
import com.inventory.dto.ProductDtos.ProductResponse;
import com.inventory.entity.MovementType;
import com.inventory.service.InventoryService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;

@RestController
@RequestMapping("/api/inventory")
public class InventoryController {

    private final InventoryService inventoryService;

    public InventoryController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<InventoryItemResponse>>> getInventory(
        @RequestParam(required = false) String search,
        @RequestParam(required = false) Long categoryId,
        @RequestParam(required = false) String stockStatus,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "10") int size,
        @RequestParam(defaultValue = "name") String sortBy,
        @RequestParam(defaultValue = "asc") String sortDir
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
            inventoryService.getInventory(search, categoryId, stockStatus, page, size, sortBy, sortDir)
        ));
    }

    @GetMapping("/summary")
    public ResponseEntity<ApiResponse<InventorySummaryResponse>> getSummary() {
        return ResponseEntity.ok(ApiResponse.ok(inventoryService.getInventorySummary()));
    }

    @GetMapping("/low-stock")
    public ResponseEntity<ApiResponse<List<ProductResponse>>> getLowStock() {
        return ResponseEntity.ok(ApiResponse.ok(inventoryService.getLowStockProducts()));
    }

    @GetMapping("/out-of-stock")
    public ResponseEntity<ApiResponse<List<ProductResponse>>> getOutOfStock() {
        return ResponseEntity.ok(ApiResponse.ok(inventoryService.getOutOfStockProducts()));
    }

    @GetMapping("/movements")
    public ResponseEntity<ApiResponse<PageResponse<StockMovementResponse>>> getMovements(
        @RequestParam(required = false) Long productId,
        @RequestParam(required = false) MovementType movementType,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
        @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "15") int size
    ) {
        Instant start = startDate != null ? startDate.atStartOfDay().toInstant(ZoneOffset.UTC) : null;
        Instant end = endDate != null ? endDate.plusDays(1).atStartOfDay().minusNanos(1).toInstant(ZoneOffset.UTC) : null;
        return ResponseEntity.ok(ApiResponse.ok(
            inventoryService.getMovements(productId, movementType, start, end, page, size)
        ));
    }

    @PostMapping("/adjust")
    public ResponseEntity<ApiResponse<StockMovementResponse>> adjustStock(
        @Valid @RequestBody StockAdjustmentRequest request,
        @AuthenticationPrincipal UserDetails userDetails
    ) {
        String username = userDetails != null ? userDetails.getUsername() : null;
        return ResponseEntity.ok(ApiResponse.ok(
            "Stock adjusted successfully",
            inventoryService.adjustStock(request, username)
        ));
    }
}
