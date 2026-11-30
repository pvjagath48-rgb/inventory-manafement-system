package com.inventory.service;

import com.inventory.dto.PageResponse;
import com.inventory.dto.PurchaseDtos.*;
import com.inventory.entity.*;
import com.inventory.exception.ResourceNotFoundException;
import com.inventory.mapper.InventoryMapper;
import com.inventory.repository.ProductRepository;
import com.inventory.repository.PurchaseRepository;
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
public class PurchaseService {

    private static final Set<String> SORT_FIELDS = Set.of("id", "purchaseNumber", "purchaseDate", "totalAmount");
    private static final DateTimeFormatter NUMBER_FMT = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");

    private final PurchaseRepository purchaseRepository;
    private final ProductRepository productRepository;
    private final SupplierService supplierService;
    private final InventoryService inventoryService;
    private final AuthService authService;
    private final InventoryMapper mapper;
    private final TransactionValidationHelper validationHelper;

    public PurchaseService(
        PurchaseRepository purchaseRepository,
        ProductRepository productRepository,
        SupplierService supplierService,
        InventoryService inventoryService,
        AuthService authService,
        InventoryMapper mapper,
        TransactionValidationHelper validationHelper
    ) {
        this.purchaseRepository = purchaseRepository;
        this.productRepository = productRepository;
        this.supplierService = supplierService;
        this.inventoryService = inventoryService;
        this.authService = authService;
        this.mapper = mapper;
        this.validationHelper = validationHelper;
    }

    @Transactional(readOnly = true)
    public PageResponse<PurchaseResponse> getPurchases(
        String search,
        Long supplierId,
        LocalDateTime startDate,
        LocalDateTime endDate,
        int page,
        int size,
        String sortBy,
        String sortDir
    ) {
        Pageable pageable = validationHelper.buildPageable(page, size, sortBy, sortDir, SORT_FIELDS, "purchaseDate");
        return PageResponse.from(
            purchaseRepository.searchPurchases(search, supplierId, startDate, endDate, pageable),
            p -> mapper.toPurchaseResponse(p, false)
        );
    }

    @Transactional(readOnly = true)
    public PurchaseResponse getPurchaseById(Long id) {
        Purchase purchase = purchaseRepository.findDetailedById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Purchase not found with ID: " + id));
        return mapper.toPurchaseResponse(purchase, true);
    }

    @Transactional
    public PurchaseResponse createPurchase(CreatePurchaseRequest request, String username) {
        validationHelper.ensureNoDuplicateProductIds(request.items(), PurchaseItemRequest::productId);

        Supplier supplier = supplierService.findSupplier(request.supplierId());
        User user = authService.getUserEntityOrNull(username);

        // Sort items by productId to acquire pessimistic row locks in deterministic order and prevent deadlocks.
        List<PurchaseItemRequest> sortedItems = request.items().stream()
            .sorted(Comparator.comparing(PurchaseItemRequest::productId))
            .toList();

        Purchase purchase = new Purchase();
        purchase.setPurchaseNumber(generatePurchaseNumber());
        purchase.setSupplier(supplier);
        purchase.setUser(user);
        purchase.setPurchaseDate(request.purchaseDate() != null ? request.purchaseDate() : LocalDateTime.now());
        purchase.setStatus("COMPLETED");
        purchase.setNotes(validationHelper.blankToNull(request.notes()));

        BigDecimal totalAmount = BigDecimal.ZERO;
        List<PendingStockUpdate> stockUpdates = new ArrayList<>();

        for (PurchaseItemRequest itemReq : sortedItems) {
            Product product = productRepository.findByIdForUpdate(itemReq.productId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with ID: " + itemReq.productId()));

            BigDecimal unitPrice = itemReq.unitPrice().setScale(2, RoundingMode.HALF_UP);
            BigDecimal lineSubtotal = unitPrice.multiply(BigDecimal.valueOf(itemReq.quantity())).setScale(2, RoundingMode.HALF_UP);

            PurchaseItem item = new PurchaseItem();
            item.setProduct(product);
            item.setQuantity(itemReq.quantity());
            item.setUnitPrice(unitPrice);
            item.setSubtotal(lineSubtotal);
            purchase.addItem(item);

            totalAmount = totalAmount.add(lineSubtotal);

            int previousStock = product.getQuantity();
            int newStock = previousStock + itemReq.quantity();
            product.setQuantity(newStock);
            productRepository.save(product);

            stockUpdates.add(new PendingStockUpdate(product, itemReq.quantity(), previousStock, newStock));
        }

        purchase.setTotalAmount(totalAmount.setScale(2, RoundingMode.HALF_UP));
        Purchase saved = purchaseRepository.save(purchase);

        for (PendingStockUpdate update : stockUpdates) {
            inventoryService.recordMovement(
                update.product(),
                MovementType.PURCHASE_IN,
                update.delta(),
                update.previousStock(),
                update.newStock(),
                ReferenceType.PURCHASE,
                saved.getId(),
                "Purchase " + saved.getPurchaseNumber(),
                user
            );
        }

        return mapper.toPurchaseResponse(saved, true);
    }

    private String generatePurchaseNumber() {
        String suffix = UUID.randomUUID().toString().substring(0, 4).toUpperCase();
        return "PUR-" + LocalDateTime.now().format(NUMBER_FMT) + "-" + suffix;
    }

    private record PendingStockUpdate(Product product, int delta, int previousStock, int newStock) {}
}
