package com.inventory.service;

import com.inventory.dto.DashboardDtos.*;
import com.inventory.dto.ProductDtos.ProductResponse;
import com.inventory.dto.PurchaseDtos.PurchaseResponse;
import com.inventory.dto.SaleDtos.SaleResponse;
import com.inventory.entity.Purchase;
import com.inventory.entity.Sale;
import com.inventory.mapper.InventoryMapper;
import com.inventory.repository.*;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class DashboardService {

    private static final DateTimeFormatter DAY_FMT = DateTimeFormatter.ofPattern("MMM dd");
    private static final DateTimeFormatter MONTH_FMT = DateTimeFormatter.ofPattern("MMM yyyy");

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final SupplierRepository supplierRepository;
    private final CustomerRepository customerRepository;
    private final SaleRepository saleRepository;
    private final PurchaseRepository purchaseRepository;
    private final SaleItemRepository saleItemRepository;
    private final InventoryMapper mapper;

    public DashboardService(
        ProductRepository productRepository,
        CategoryRepository categoryRepository,
        SupplierRepository supplierRepository,
        CustomerRepository customerRepository,
        SaleRepository saleRepository,
        PurchaseRepository purchaseRepository,
        SaleItemRepository saleItemRepository,
        InventoryMapper mapper
    ) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
        this.supplierRepository = supplierRepository;
        this.customerRepository = customerRepository;
        this.saleRepository = saleRepository;
        this.purchaseRepository = purchaseRepository;
        this.saleItemRepository = saleItemRepository;
        this.mapper = mapper;
    }

    @Transactional(readOnly = true)
    public DashboardSummaryResponse getSummary() {
        return new DashboardSummaryResponse(
            productRepository.count(),
            categoryRepository.count(),
            supplierRepository.count(),
            customerRepository.count(),
            saleRepository.count(),
            purchaseRepository.count(),
            saleRepository.sumTotalRevenue(),
            purchaseRepository.sumTotalPurchaseAmount(),
            productRepository.calculateTotalStockCostValue(),
            productRepository.countLowStockProducts(),
            productRepository.countOutOfStockProducts()
        );
    }

    @Transactional(readOnly = true)
    public SalesChartResponse getSalesChart() {
        LocalDate today = LocalDate.now();
        LocalDate dailyStart = today.minusDays(13);
        LocalDateTime monthlyStart = today.withDayOfMonth(1).minusMonths(5).atStartOfDay();
        LocalDateTime now = today.plusDays(1).atStartOfDay().minusNanos(1);

        List<Sale> sales = saleRepository.findForReport(null, monthlyStart, now);
        List<Purchase> purchases = purchaseRepository.findForReport(null, monthlyStart, now);

        // Daily series (last 14 days)
        Map<LocalDate, BigDecimal> dailySalesMap = new LinkedHashMap<>();
        Map<LocalDate, BigDecimal> dailyPurchaseMap = new LinkedHashMap<>();
        Map<LocalDate, Long> dailyCountMap = new LinkedHashMap<>();
        for (int i = 0; i < 14; i++) {
            LocalDate d = dailyStart.plusDays(i);
            dailySalesMap.put(d, BigDecimal.ZERO);
            dailyPurchaseMap.put(d, BigDecimal.ZERO);
            dailyCountMap.put(d, 0L);
        }

        for (Sale s : sales) {
            LocalDate d = s.getSaleDate().toLocalDate();
            if (!d.isBefore(dailyStart) && !d.isAfter(today)) {
                dailySalesMap.merge(d, s.getGrandTotal(), BigDecimal::add);
                dailyCountMap.merge(d, 1L, Long::sum);
            }
        }
        for (Purchase p : purchases) {
            LocalDate d = p.getPurchaseDate().toLocalDate();
            if (!d.isBefore(dailyStart) && !d.isAfter(today)) {
                dailyPurchaseMap.merge(d, p.getTotalAmount(), BigDecimal::add);
            }
        }

        List<SalesChartPoint> dailyOverview = dailySalesMap.keySet().stream()
            .map(d -> new SalesChartPoint(
                d.format(DAY_FMT),
                dailySalesMap.get(d),
                dailyPurchaseMap.get(d),
                dailyCountMap.get(d)
            ))
            .toList();

        // Monthly series (last 6 months)
        YearMonth currentMonth = YearMonth.from(today);
        YearMonth startMonth = currentMonth.minusMonths(5);
        Map<YearMonth, BigDecimal> monthSalesMap = new LinkedHashMap<>();
        Map<YearMonth, BigDecimal> monthPurchaseMap = new LinkedHashMap<>();
        Map<YearMonth, Long> monthCountMap = new LinkedHashMap<>();
        for (int i = 0; i < 6; i++) {
            YearMonth ym = startMonth.plusMonths(i);
            monthSalesMap.put(ym, BigDecimal.ZERO);
            monthPurchaseMap.put(ym, BigDecimal.ZERO);
            monthCountMap.put(ym, 0L);
        }

        for (Sale s : sales) {
            YearMonth ym = YearMonth.from(s.getSaleDate());
            if (monthSalesMap.containsKey(ym)) {
                monthSalesMap.merge(ym, s.getGrandTotal(), BigDecimal::add);
                monthCountMap.merge(ym, 1L, Long::sum);
            }
        }
        for (Purchase p : purchases) {
            YearMonth ym = YearMonth.from(p.getPurchaseDate());
            if (monthPurchaseMap.containsKey(ym)) {
                monthPurchaseMap.merge(ym, p.getTotalAmount(), BigDecimal::add);
            }
        }

        List<SalesChartPoint> monthlyRevenue = monthSalesMap.keySet().stream()
            .map(ym -> new SalesChartPoint(
                ym.format(MONTH_FMT),
                monthSalesMap.get(ym),
                monthPurchaseMap.get(ym),
                monthCountMap.get(ym)
            ))
            .toList();

        return new SalesChartResponse(dailyOverview, monthlyRevenue);
    }

    @Transactional(readOnly = true)
    public RecentTransactionsResponse getRecentTransactions() {
        List<SaleResponse> recentSales = saleRepository.findRecentSales(PageRequest.of(0, 5)).stream()
            .map(s -> mapper.toSaleResponse(s, false))
            .toList();
        List<PurchaseResponse> recentPurchases = purchaseRepository.findRecentPurchases(PageRequest.of(0, 5)).stream()
            .map(p -> mapper.toPurchaseResponse(p, false))
            .toList();
        List<ProductResponse> lowStockAlerts = productRepository.findLowStockProducts().stream()
            .limit(8)
            .map(mapper::toProductResponse)
            .toList();
        return new RecentTransactionsResponse(recentSales, recentPurchases, lowStockAlerts);
    }

    @Transactional(readOnly = true)
    public List<TopProductResponse> getTopProducts() {
        return saleItemRepository.findTopSellingProducts(PageRequest.of(0, 5)).stream()
            .map(row -> new TopProductResponse(
                (Long) row[0],
                (String) row[1],
                (String) row[2],
                ((Number) row[3]).longValue(),
                (BigDecimal) row[4]
            ))
            .toList();
    }
}
