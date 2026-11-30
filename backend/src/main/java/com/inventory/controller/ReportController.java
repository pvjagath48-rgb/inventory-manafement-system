package com.inventory.controller;

import com.inventory.dto.ApiResponse;
import com.inventory.dto.ReportDtos.*;
import com.inventory.service.ReportService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reportService;

    public ReportController(ReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping("/sales")
    public ResponseEntity<ApiResponse<SalesReportResponse>> salesReport(
        @RequestParam(defaultValue = "MONTHLY") String period,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        return ResponseEntity.ok(ApiResponse.ok(reportService.getSalesReport(period, startDate, endDate)));
    }

    @GetMapping("/purchases")
    public ResponseEntity<ApiResponse<PurchaseReportResponse>> purchaseReport(
        @RequestParam(required = false) Long supplierId,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        return ResponseEntity.ok(ApiResponse.ok(reportService.getPurchaseReport(supplierId, startDate, endDate)));
    }

    @GetMapping("/inventory")
    public ResponseEntity<ApiResponse<InventoryReportResponse>> inventoryReport(
        @RequestParam(defaultValue = "ALL") String filter
    ) {
        return ResponseEntity.ok(ApiResponse.ok(reportService.getInventoryReport(filter)));
    }

    @GetMapping("/revenue")
    public ResponseEntity<ApiResponse<RevenueReportResponse>> revenueReport(
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        return ResponseEntity.ok(ApiResponse.ok(reportService.getRevenueReport(startDate, endDate)));
    }

    @GetMapping("/suppliers")
    public ResponseEntity<ApiResponse<List<SupplierReportRow>>> supplierReport() {
        return ResponseEntity.ok(ApiResponse.ok(reportService.getSupplierReport()));
    }

    @GetMapping("/customers")
    public ResponseEntity<ApiResponse<List<CustomerReportRow>>> customerReport() {
        return ResponseEntity.ok(ApiResponse.ok(reportService.getCustomerReport()));
    }
}
