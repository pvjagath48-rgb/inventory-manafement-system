package com.inventory.controller;

import com.inventory.dto.ApiResponse;
import com.inventory.dto.DashboardDtos.*;
import com.inventory.service.DashboardService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/summary")
    public ResponseEntity<ApiResponse<DashboardSummaryResponse>> getSummary() {
        return ResponseEntity.ok(ApiResponse.ok(dashboardService.getSummary()));
    }

    @GetMapping("/sales-chart")
    public ResponseEntity<ApiResponse<SalesChartResponse>> getSalesChart() {
        return ResponseEntity.ok(ApiResponse.ok(dashboardService.getSalesChart()));
    }

    @GetMapping("/recent-transactions")
    public ResponseEntity<ApiResponse<RecentTransactionsResponse>> getRecentTransactions() {
        return ResponseEntity.ok(ApiResponse.ok(dashboardService.getRecentTransactions()));
    }

    @GetMapping("/top-products")
    public ResponseEntity<ApiResponse<List<TopProductResponse>>> getTopProducts() {
        return ResponseEntity.ok(ApiResponse.ok(dashboardService.getTopProducts()));
    }
}
