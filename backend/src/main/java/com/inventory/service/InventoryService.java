package com.inventory.service;

import com.inventory.dto.InventoryDtos.*;
import com.inventory.dto.PageResponse;
import com.inventory.dto.ProductDtos.ProductResponse;
import com.inventory.entity.*;
import com.inventory.exception.BadRequestException;
import com.inventory.exception.InsufficientStockException;
import com.inventory.exception.ResourceNotFoundException;
import com.inventory.mapper.InventoryMapper;
import com.inventory.repository.ProductRepository;
import com.inventory.repository.StockMovementRepository;
import com.inventory.validation.TransactionValidationHelper;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;

@Service
public class InventoryService {

    private static final Set<String> INVENTORY_SORT_FIELDS = Set.of("id", "name", "sku", "quantity", "purchasePrice", "sellingPrice");
    private static final Set<String> MOVEMENT_SORT_FIELDS = Set.of("id", "createdAt", "movementType", "quantityChange");

    private final ProductRepository productRepository;
    private final StockMovementRepository stockMovementRepository;
    private final AuthService authService;
    private final InventoryMapper mapper;
    private final TransactionValidationHelper validationHelper;

    public InventoryService(
        ProductRepository productRepository,
        StockMovementRepository stockMovementRepository,
        AuthService authService,
        InventoryMapper mapper,
        TransactionValidationHelper validationHelper
    ) {
        this.productRepository = productRepository;
        this.stockMovementRepository = stockMovementRepository;
        this.authService = authService;
        this.mapper = mapper;
        this.validationHelper = validationHelper;
    }

    @Transactional(readOnly = true)
    public PageResponse<InventoryItemResponse> getInventory(
        String search,
        Long categoryId,
        String stockStatus,
        int page,
        int size,
        String sortBy,
        String sortDir
    ) {
        Pageable pageable = validationHelper.buildPageable(page, size, sortBy, sortDir, INVENTORY_SORT_FIELDS, "name");
        return PageResponse.from(
            productRepository.searchProducts(search, categoryId, null, stockStatus, true, pageable),
            mapper::toInventoryItem
        );
    }

    @Transactional(readOnly = true)
    public InventorySummaryResponse getInventorySummary() {
        long totalProducts = productRepository.count();
        long totalUnits = productRepository.calculateTotalUnitsInStock();
        long lowStock = productRepository.countLowStockProducts();
        long outOfStock = productRepository.countOutOfStockProducts();
        BigDecimal costVal = productRepository.calculateTotalStockCostValue();
        BigDecimal retailVal = productRepository.calculateTotalStockRetailValue();
        return new InventorySummaryResponse(totalProducts, totalUnits, lowStock, outOfStock, costVal, retailVal);
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> getLowStockProducts() {
        return productRepository.findLowStockProducts().stream()
            .map(mapper::toProductResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> getOutOfStockProducts() {
        return productRepository.findOutOfStockProducts().stream()
            .map(mapper::toProductResponse)
            .toList();
    }

    @Transactional(readOnly = true)
    public PageResponse<StockMovementResponse> getMovements(
        Long productId,
        MovementType movementType,
        Instant startDate,
        Instant endDate,
        int page,
        int size
    ) {
        Pageable pageable = validationHelper.buildPageable(page, size, "createdAt", "desc", MOVEMENT_SORT_FIELDS, "createdAt");
        return PageResponse.from(
            stockMovementRepository.searchMovements(productId, movementType, startDate, endDate, pageable),
            mapper::toStockMovementResponse
        );
    }

    @Transactional
    public StockMovementResponse adjustStock(StockAdjustmentRequest request, String username) {
        if (request.quantityChange() == 0) {
            throw new BadRequestException("Quantity change cannot be zero.");
        }

        Product product = productRepository.findByIdForUpdate(request.productId())
            .orElseThrow(() -> new ResourceNotFoundException("Product not found with ID: " + request.productId()));

        int previousStock = product.getQuantity();
        int newStock = previousStock + request.quantityChange();
        if (newStock < 0) {
            throw new InsufficientStockException(
                "Cannot reduce stock below zero for '" + product.getName() + "'. Available: " + previousStock
            );
        }

        product.setQuantity(newStock);
        productRepository.save(product);

        MovementType type = request.quantityChange() > 0 ? MovementType.ADJUSTMENT_IN : MovementType.ADJUSTMENT_OUT;
        User user = authService.getUserEntityOrNull(username);
        StockMovement movement = recordMovement(
            product,
            type,
            request.quantityChange(),
            previousStock,
            newStock,
            ReferenceType.MANUAL_ADJUSTMENT,
            null,
            request.reason().trim(),
            user
        );
        return mapper.toStockMovementResponse(movement);
    }

    public StockMovement recordMovement(
        Product product,
        MovementType movementType,
        int quantityChange,
        int previousStock,
        int newStock,
        ReferenceType referenceType,
        Long referenceId,
        String reason,
        User performedBy
    ) {
        StockMovement movement = new StockMovement();
        movement.setProduct(product);
        movement.setMovementType(movementType);
        movement.setQuantityChange(quantityChange);
        movement.setPreviousStock(previousStock);
        movement.setNewStock(newStock);
        movement.setReferenceType(referenceType);
        movement.setReferenceId(referenceId);
        movement.setReason(reason);
        movement.setPerformedBy(performedBy);
        return stockMovementRepository.save(movement);
    }
}
