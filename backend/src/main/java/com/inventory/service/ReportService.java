package com.inventory.service;

import com.inventory.dto.InventoryDtos.InventoryItemResponse;
import com.inventory.dto.InventoryDtos.InventorySummaryResponse;
import com.inventory.dto.PurchaseDtos.PurchaseResponse;
import com.inventory.dto.ReportDtos.*;
import com.inventory.dto.SaleDtos.SaleResponse;
import com.inventory.entity.Customer;
import com.inventory.entity.Product;
import com.inventory.entity.Purchase;
import com.inventory.entity.Sale;
import com.inventory.entity.Supplier;
import com.inventory.mapper.InventoryMapper;
import com.inventory.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class ReportService {

    private static final DateTimeFormatter MONTH_FMT = DateTimeFormatter.ofPattern("MMM yyyy");

    private final SaleRepository saleRepository;
    private final PurchaseRepository purchaseRepository;
    private final ProductRepository productRepository;
    private final SupplierRepository supplierRepository;
    private final CustomerRepository customerRepository;
    private final InventoryService inventoryService;
    private final InventoryMapper mapper;

    public ReportService(
        SaleRepository saleRepository,
        PurchaseRepository purchaseRepository,
        ProductRepository productRepository,
        SupplierRepository supplierRepository,
        CustomerRepository customerRepository,
        InventoryService inventoryService,
        InventoryMapper mapper
    ) {
        this.saleRepository = saleRepository;
        this.purchaseRepository = purchaseRepository;
        this.productRepository = productRepository;
        this.supplierRepository = supplierRepository;
        this.customerRepository = customerRepository;
        this.inventoryService = inventoryService;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public SalesReportResponse getSalesReport(String period, LocalDate startDate, LocalDate endDate) {
        String normalizedPeriod = period == null ? "MONTHLY" : period.trim().toUpperCase();
        DateRange range = resolveRange(normalizedPeriod, startDate, endDate);

        List<Sale> sales = saleRepository.findForReport(null, range.start(), range.end());
        BigDecimal subtotal = BigDecimal.ZERO;
        BigDecimal discount = BigDecimal.ZERO;
        BigDecimal tax = BigDecimal.ZERO;
        BigDecimal revenue = BigDecimal.ZERO;

        for (Sale s : sales) {
            subtotal = subtotal.add(s.getSubtotal());
            discount = discount.add(s.getDiscountAmount());
            tax = tax.add(s.getTaxAmount());
            revenue = revenue.add(s.getGrandTotal());
        }

        List<SaleResponse> rows = sales.stream().map(s -> mapper.toSaleResponse(s, false)).toList();
        return new SalesReportResponse(normalizedPeriod, rows.size(), subtotal, discount, tax, revenue, rows);
    }

    @Transactional(readOnly = true)
    public PurchaseReportResponse getPurchaseReport(Long supplierId, LocalDate startDate, LocalDate endDate) {
        DateRange range = resolveRange("CUSTOM", startDate, endDate);
        List<Purchase> purchases = purchaseRepository.findForReport(supplierId, range.start(), range.end());
        BigDecimal totalSpent = purchases.stream()
            .map(Purchase::getTotalAmount)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<PurchaseResponse> rows = purchases.stream().map(p -> mapper.toPurchaseResponse(p, false)).toList();
        return new PurchaseReportResponse(rows.size(), totalSpent, rows);
    }

    @Transactional(readOnly = true)
    public InventoryReportResponse getInventoryReport(String filter) {
        InventorySummaryResponse summary = inventoryService.getInventorySummary();
        String normalized = filter == null ? "ALL" : filter.trim().toUpperCase();

        List<Product> products = switch (normalized) {
            case "LOW_STOCK" -> productRepository.findLowStockProducts();
            case "OUT_OF_STOCK" -> productRepository.findOutOfStockProducts();
            default -> productRepository.findAll().stream()
                .filter(Product::isActive)
                .sorted(Comparator.comparing(Product::getName))
                .toList();
        };

        List<InventoryItemResponse> items = products.stream().map(mapper::toInventoryItem).toList();
        return new InventoryReportResponse(summary, items);
    }

    @Transactional(readOnly = true)
    public RevenueReportResponse getRevenueReport(LocalDate startDate, LocalDate endDate) {
        LocalDate effectiveEnd = endDate != null ? endDate : LocalDate.now();
        LocalDate effectiveStart = startDate != null ? startDate : effectiveEnd.withDayOfMonth(1).minusMonths(5);

        LocalDateTime startDt = effectiveStart.atStartOfDay();
        LocalDateTime endDt = effectiveEnd.plusDays(1).atStartOfDay().minusNanos(1);

        List<Sale> sales = saleRepository.findForReport(null, startDt, endDt);
        List<Purchase> purchases = purchaseRepository.findForReport(null, startDt, endDt);

        Map<YearMonth, BigDecimal> salesByMonth = new LinkedHashMap<>();
        Map<YearMonth, BigDecimal> purchasesByMonth = new LinkedHashMap<>();
        Map<YearMonth, Long> salesCountByMonth = new LinkedHashMap<>();
        Map<YearMonth, Long> purchasesCountByMonth = new LinkedHashMap<>();

        YearMonth cursor = YearMonth.from(effectiveStart);
        YearMonth endMonth = YearMonth.from(effectiveEnd);
        while (!cursor.isAfter(endMonth)) {
            salesByMonth.put(cursor, BigDecimal.ZERO);
            purchasesByMonth.put(cursor, BigDecimal.ZERO);
            salesCountByMonth.put(cursor, 0L);
            purchasesCountByMonth.put(cursor, 0L);
            cursor = cursor.plusMonths(1);
        }

        BigDecimal totalRevenue = BigDecimal.ZERO;
        for (Sale s : sales) {
            totalRevenue = totalRevenue.add(s.getGrandTotal());
            YearMonth ym = YearMonth.from(s.getSaleDate());
            salesByMonth.merge(ym, s.getGrandTotal(), BigDecimal::add);
            salesCountByMonth.merge(ym, 1L, Long::sum);
        }

        BigDecimal totalPurchaseCost = BigDecimal.ZERO;
        for (Purchase p : purchases) {
            totalPurchaseCost = totalPurchaseCost.add(p.getTotalAmount());
            YearMonth ym = YearMonth.from(p.getPurchaseDate());
            purchasesByMonth.merge(ym, p.getTotalAmount(), BigDecimal::add);
            purchasesCountByMonth.merge(ym, 1L, Long::sum);
        }

        List<RevenueReportPoint> breakdown = salesByMonth.keySet().stream()
            .map(ym -> {
                BigDecimal rev = salesByMonth.getOrDefault(ym, BigDecimal.ZERO);
                BigDecimal cost = purchasesByMonth.getOrDefault(ym, BigDecimal.ZERO);
                return new RevenueReportPoint(
                    ym.format(MONTH_FMT),
                    rev,
                    cost,
                    rev.subtract(cost),
                    salesCountByMonth.getOrDefault(ym, 0L),
                    purchasesCountByMonth.getOrDefault(ym, 0L)
                );
            })
            .toList();

        return new RevenueReportResponse(
            totalRevenue,
            totalPurchaseCost,
            totalRevenue.subtract(totalPurchaseCost),
            productRepository.calculateTotalStockCostValue(),
            breakdown
        );
    }

    @Transactional(readOnly = true)
    public List<SupplierReportRow> getSupplierReport() {
        List<Supplier> suppliers = supplierRepository.findAll();
        List<Product> products = productRepository.findAll();
        List<Purchase> purchases = purchaseRepository.findAll();

        return suppliers.stream().map(s -> {
            long productCount = products.stream().filter(p -> p.getSupplier().getId().equals(s.getId())).count();
            List<Purchase> supplierPurchases = purchases.stream().filter(p -> p.getSupplier().getId().equals(s.getId())).toList();
            BigDecimal total = supplierPurchases.stream()
                .map(Purchase::getTotalAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
            return new SupplierReportRow(
                s.getId(),
                s.getCompanyName(),
                s.getSupplierName(),
                s.getEmail(),
                s.getPhone(),
                productCount,
                supplierPurchases.size(),
                total
            );
        }).toList();
    }

    @Transactional(readOnly = true)
    public List<CustomerReportRow> getCustomerReport() {
        List<Customer> customers = customerRepository.findAll();
        List<Sale> sales = saleRepository.findAll();

        return customers.stream().map(c -> {
            List<Sale> customerSales = sales.stream().filter(s -> s.getCustomer().getId().equals(c.getId())).toList();
            BigDecimal total = customerSales.stream()
                .map(Sale::getGrandTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
            return new CustomerReportRow(
                c.getId(),
                c.getName(),
                c.getEmail(),
                c.getPhone(),
                customerSales.size(),
                total
            );
        }).toList();
    }

    private DateRange resolveRange(String period, LocalDate startDate, LocalDate endDate) {
        if (startDate != null || endDate != null) {
            LocalDateTime start = startDate != null ? startDate.atStartOfDay() : null;
            LocalDateTime end = endDate != null ? endDate.plusDays(1).atStartOfDay().minusNanos(1) : null;
            return new DateRange(start, end);
        }
        LocalDate today = LocalDate.now();
        LocalDate start = switch (period) {
            case "DAILY" -> today;
            case "WEEKLY" -> today.minusDays(6);
            case "MONTHLY" -> today.withDayOfMonth(1);
            case "ANNUAL" -> today.withDayOfYear(1);
            default -> null;
        };
        return new DateRange(
            start != null ? start.atStartOfDay() : null,
            start != null ? today.plusDays(1).atStartOfDay().minusNanos(1) : null
        );
    }

    private record DateRange(LocalDateTime start, LocalDateTime end) {}
}
