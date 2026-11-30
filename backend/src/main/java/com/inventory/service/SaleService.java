package com.inventory.service;

import com.inventory.dto.PageResponse;
import com.inventory.dto.SaleDtos.*;
import com.inventory.entity.*;
import com.inventory.exception.BadRequestException;
import com.inventory.exception.InsufficientStockException;
import com.inventory.exception.ResourceNotFoundException;
import com.inventory.mapper.InventoryMapper;
import com.inventory.repository.ProductRepository;
import com.inventory.repository.SaleRepository;
import com.inventory.validation.TransactionValidationHelper;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
public class SaleService {

    private static final Set<String> SORT_FIELDS = Set.of("id", "invoiceNumber", "saleDate", "grandTotal");
    private static final DateTimeFormatter NUMBER_FMT = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");
    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);

    private final SaleRepository saleRepository;
    private final ProductRepository productRepository;
    private final CustomerService customerService;
    private final InventoryService inventoryService;
    private final AuthService authService;
    private final InventoryMapper mapper;
    private final TransactionValidationHelper validationHelper;

    public SaleService(
        SaleRepository saleRepository,
        ProductRepository productRepository,
        CustomerService customerService,
        InventoryService inventoryService,
        AuthService authService,
        InventoryMapper mapper,
        TransactionValidationHelper validationHelper
    ) {
        this.saleRepository = saleRepository;
        this.productRepository = productRepository;
        this.customerService = customerService;
        this.inventoryService = inventoryService;
        this.authService = authService;
        this.mapper = mapper;
        this.validationHelper = validationHelper;
    }

    @Transactional(readOnly = true)
    public PageResponse<SaleResponse> getSales(
        String search,
        Long customerId,
        LocalDateTime startDate,
        LocalDateTime endDate,
        int page,
        int size,
        String sortBy,
        String sortDir
    ) {
        Pageable pageable = validationHelper.buildPageable(page, size, sortBy, sortDir, SORT_FIELDS, "saleDate");
        return PageResponse.from(
            saleRepository.searchSales(search, customerId, startDate, endDate, pageable),
            s -> mapper.toSaleResponse(s, false)
        );
    }

    @Transactional(readOnly = true)
    public SaleResponse getSaleById(Long id) {
        Sale sale = saleRepository.findDetailedById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Sale invoice not found with ID: " + id));
        return mapper.toSaleResponse(sale, true);
    }

    @Transactional
    public SaleResponse createSale(CreateSaleRequest request, String username) {
        validationHelper.ensureNoDuplicateProductIds(request.items(), SaleItemRequest::productId);

        Customer customer = customerService.findCustomer(request.customerId());
        User user = authService.getUserEntityOrNull(username);

        // Lock products in deterministic productId order to prevent concurrent overselling and deadlocks.
        List<SaleItemRequest> sortedItems = request.items().stream()
            .sorted(Comparator.comparing(SaleItemRequest::productId))
            .toList();

        Sale sale = new Sale();
        sale.setInvoiceNumber(generateInvoiceNumber());
        sale.setCustomer(customer);
        sale.setUser(user);
        sale.setSaleDate(request.saleDate() != null ? request.saleDate() : LocalDateTime.now());
        sale.setPaymentMethod(request.paymentMethod() != null ? request.paymentMethod().name() : PaymentMethod.CASH.name());
        sale.setStatus("COMPLETED");
        sale.setNotes(validationHelper.blankToNull(request.notes()));

        BigDecimal subtotal = BigDecimal.ZERO;
        List<PendingStockUpdate> stockUpdates = new ArrayList<>();

        for (SaleItemRequest itemReq : sortedItems) {
            Product product = productRepository.findByIdForUpdate(itemReq.productId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with ID: " + itemReq.productId()));

            if (!product.isActive()) {
                throw new BadRequestException("Product '" + product.getName() + "' is inactive and cannot be sold.");
            }
            if (product.getQuantity() < itemReq.quantity()) {
                throw new InsufficientStockException(
                    "Insufficient stock for '" + product.getName() + "' (SKU: " + product.getSku() +
                    "). Available: " + product.getQuantity() + ", Requested: " + itemReq.quantity()
                );
            }

            BigDecimal unitPrice = (itemReq.unitPrice() != null ? itemReq.unitPrice() : product.getSellingPrice())
                .setScale(2, RoundingMode.HALF_UP);
            BigDecimal lineSubtotal = unitPrice.multiply(BigDecimal.valueOf(itemReq.quantity())).setScale(2, RoundingMode.HALF_UP);

            SaleItem item = new SaleItem();
            item.setProduct(product);
            item.setQuantity(itemReq.quantity());
            item.setUnitPrice(unitPrice);
            item.setSubtotal(lineSubtotal);
            sale.addItem(item);

            subtotal = subtotal.add(lineSubtotal);

            int previousStock = product.getQuantity();
            int newStock = previousStock - itemReq.quantity();
            product.setQuantity(newStock);
            productRepository.save(product);

            stockUpdates.add(new PendingStockUpdate(product, -itemReq.quantity(), previousStock, newStock));
        }

        BigDecimal discountPercent = request.discountPercent() != null
            ? request.discountPercent().setScale(2, RoundingMode.HALF_UP)
            : BigDecimal.ZERO;
        BigDecimal taxPercent = request.taxPercent() != null
            ? request.taxPercent().setScale(2, RoundingMode.HALF_UP)
            : BigDecimal.ZERO;

        BigDecimal discountAmount = subtotal.multiply(discountPercent).divide(HUNDRED, 2, RoundingMode.HALF_UP);
        BigDecimal taxableAmount = subtotal.subtract(discountAmount);
        BigDecimal taxAmount = taxableAmount.multiply(taxPercent).divide(HUNDRED, 2, RoundingMode.HALF_UP);
        BigDecimal grandTotal = taxableAmount.add(taxAmount).setScale(2, RoundingMode.HALF_UP);

        sale.setSubtotal(subtotal.setScale(2, RoundingMode.HALF_UP));
        sale.setDiscountPercent(discountPercent);
        sale.setDiscountAmount(discountAmount);
        sale.setTaxPercent(taxPercent);
        sale.setTaxAmount(taxAmount);
        sale.setGrandTotal(grandTotal);

        Sale saved = saleRepository.save(sale);

        for (PendingStockUpdate update : stockUpdates) {
            inventoryService.recordMovement(
                update.product(),
                MovementType.SALE_OUT,
                update.delta(),
                update.previousStock(),
                update.newStock(),
                ReferenceType.SALE,
                saved.getId(),
                "Sale " + saved.getInvoiceNumber(),
                user
            );
        }

        return mapper.toSaleResponse(saved, true);
    }

    private String generateInvoiceNumber() {
        String suffix = UUID.randomUUID().toString().substring(0, 4).toUpperCase();
        return "INV-" + LocalDateTime.now().format(NUMBER_FMT) + "-" + suffix;
    }

    private record PendingStockUpdate(Product product, int delta, int previousStock, int newStock) {}
}
