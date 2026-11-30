package com.inventory.service;

import com.inventory.dto.PageResponse;
import com.inventory.dto.ProductDtos.*;
import com.inventory.entity.Category;
import com.inventory.entity.Product;
import com.inventory.entity.Supplier;
import com.inventory.exception.BadRequestException;
import com.inventory.exception.DuplicateResourceException;
import com.inventory.exception.ResourceNotFoundException;
import com.inventory.mapper.InventoryMapper;
import com.inventory.repository.ProductRepository;
import com.inventory.repository.PurchaseItemRepository;
import com.inventory.repository.SaleItemRepository;
import com.inventory.repository.StockMovementRepository;
import com.inventory.validation.TransactionValidationHelper;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;

@Service
public class ProductService {

    private static final Set<String> SORT_FIELDS = Set.of("id", "name", "sku", "purchasePrice", "sellingPrice", "quantity", "createdAt");

    private final ProductRepository productRepository;
    private final CategoryService categoryService;
    private final SupplierService supplierService;
    private final PurchaseItemRepository purchaseItemRepository;
    private final SaleItemRepository saleItemRepository;
    private final StockMovementRepository stockMovementRepository;
    private final InventoryMapper mapper;
    private final TransactionValidationHelper validationHelper;

    public ProductService(
        ProductRepository productRepository,
        CategoryService categoryService,
        SupplierService supplierService,
        PurchaseItemRepository purchaseItemRepository,
        SaleItemRepository saleItemRepository,
        StockMovementRepository stockMovementRepository,
        InventoryMapper mapper,
        TransactionValidationHelper validationHelper
    ) {
        this.productRepository = productRepository;
        this.categoryService = categoryService;
        this.supplierService = supplierService;
        this.purchaseItemRepository = purchaseItemRepository;
        this.saleItemRepository = saleItemRepository;
        this.stockMovementRepository = stockMovementRepository;
        this.mapper = mapper;
        this.validationHelper = validationHelper;
    }

    @Transactional(readOnly = true)
    public PageResponse<ProductResponse> getProducts(
        String search,
        Long categoryId,
        Long supplierId,
        String stockStatus,
        Boolean activeOnly,
        int page,
        int size,
        String sortBy,
        String sortDir
    ) {
        Pageable pageable = validationHelper.buildPageable(page, size, sortBy, sortDir, SORT_FIELDS, "id");
        return PageResponse.from(
            productRepository.searchProducts(search, categoryId, supplierId, stockStatus, activeOnly, pageable),
            mapper::toProductResponse
        );
    }

    @Transactional(readOnly = true)
    public ProductResponse getProductById(Long id) {
        Product product = productRepository.findDetailedById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Product not found with ID: " + id));
        return mapper.toProductResponse(product);
    }

    @Transactional
    public ProductResponse createProduct(ProductRequest request) {
        String sku = request.sku().trim().toUpperCase();
        String barcode = validationHelper.blankToNull(request.barcode());

        if (productRepository.existsBySkuIgnoreCase(sku)) {
            throw new DuplicateResourceException("A product with SKU '" + sku + "' already exists.");
        }
        if (barcode != null && productRepository.existsByBarcodeIgnoreCase(barcode)) {
            throw new DuplicateResourceException("A product with barcode '" + barcode + "' already exists.");
        }

        Category category = categoryService.findCategory(request.categoryId());
        Supplier supplier = supplierService.findSupplier(request.supplierId());

        Product product = new Product();
        applyFields(product, request, sku, barcode, category, supplier);
        Product saved = productRepository.save(product);
        return mapper.toProductResponse(saved);
    }

    @Transactional
    public ProductResponse updateProduct(Long id, ProductRequest request) {
        Product product = productRepository.findDetailedById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Product not found with ID: " + id));

        String sku = request.sku().trim().toUpperCase();
        String barcode = validationHelper.blankToNull(request.barcode());

        if (productRepository.existsBySkuIgnoreCaseAndIdNot(sku, id)) {
            throw new DuplicateResourceException("A product with SKU '" + sku + "' already exists.");
        }
        if (barcode != null && productRepository.existsByBarcodeIgnoreCaseAndIdNot(barcode, id)) {
            throw new DuplicateResourceException("A product with barcode '" + barcode + "' already exists.");
        }

        Category category = categoryService.findCategory(request.categoryId());
        Supplier supplier = supplierService.findSupplier(request.supplierId());

        applyFields(product, request, sku, barcode, category, supplier);
        Product saved = productRepository.save(product);
        return mapper.toProductResponse(saved);
    }

    @Transactional
    public void deleteProduct(Long id) {
        Product product = productRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException("Product not found with ID: " + id));

        boolean hasTransactions = purchaseItemRepository.existsByProductId(id)
            || saleItemRepository.existsByProductId(id)
            || stockMovementRepository.existsByProductId(id);

        if (hasTransactions) {
            throw new BadRequestException(
                "Cannot delete product '" + product.getName() + "' because it has purchase, sale, or stock movement history. Deactivate it instead."
            );
        }
        productRepository.delete(product);
    }

    private void applyFields(
        Product product,
        ProductRequest request,
        String sku,
        String barcode,
        Category category,
        Supplier supplier
    ) {
        product.setName(request.name().trim());
        product.setSku(sku);
        product.setBarcode(barcode);
        product.setCategory(category);
        product.setSupplier(supplier);
        product.setPurchasePrice(request.purchasePrice());
        product.setSellingPrice(request.sellingPrice());
        product.setQuantity(request.quantity());
        product.setMinStockLevel(request.minStockLevel());
        product.setDescription(validationHelper.blankToNull(request.description()));
        product.setImageUrl(validationHelper.blankToNull(request.imageUrl()));
        if (request.active() != null) {
            product.setActive(request.active());
        }
    }
}
