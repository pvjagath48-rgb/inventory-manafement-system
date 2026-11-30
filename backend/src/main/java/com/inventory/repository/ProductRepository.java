package com.inventory.repository;

import com.inventory.entity.Product;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {

    boolean existsBySkuIgnoreCase(String sku);
    boolean existsBySkuIgnoreCaseAndIdNot(String sku, Long id);
    boolean existsByBarcodeIgnoreCase(String barcode);
    boolean existsByBarcodeIgnoreCaseAndIdNot(String barcode, Long id);
    boolean existsByCategoryId(Long categoryId);
    boolean existsBySupplierId(Long supplierId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Product p WHERE p.id = :id")
    Optional<Product> findByIdForUpdate(@Param("id") Long id);

    @Query("""
        SELECT p FROM Product p
        JOIN FETCH p.category c
        JOIN FETCH p.supplier s
        WHERE p.id = :id
        """)
    Optional<Product> findDetailedById(@Param("id") Long id);

    @Query(value = """
        SELECT p FROM Product p
        JOIN FETCH p.category c
        JOIN FETCH p.supplier s
        WHERE (:activeOnly IS NULL OR p.active = :activeOnly)
          AND (:categoryId IS NULL OR c.id = :categoryId)
          AND (:supplierId IS NULL OR s.id = :supplierId)
          AND (:search IS NULL OR :search = '' OR
               LOWER(p.name) LIKE LOWER(CONCAT('%', :search, '%')) OR
               LOWER(p.sku) LIKE LOWER(CONCAT('%', :search, '%')) OR
               LOWER(COALESCE(p.barcode, '')) LIKE LOWER(CONCAT('%', :search, '%')))
          AND (:stockStatus IS NULL OR :stockStatus = '' OR :stockStatus = 'ALL' OR
               (:stockStatus = 'OUT_OF_STOCK' AND p.quantity = 0) OR
               (:stockStatus = 'LOW_STOCK' AND p.quantity > 0 AND p.quantity <= p.minStockLevel) OR
               (:stockStatus = 'IN_STOCK' AND p.quantity > p.minStockLevel))
        """,
        countQuery = """
        SELECT COUNT(p) FROM Product p
        WHERE (:activeOnly IS NULL OR p.active = :activeOnly)
          AND (:categoryId IS NULL OR p.category.id = :categoryId)
          AND (:supplierId IS NULL OR p.supplier.id = :supplierId)
          AND (:search IS NULL OR :search = '' OR
               LOWER(p.name) LIKE LOWER(CONCAT('%', :search, '%')) OR
               LOWER(p.sku) LIKE LOWER(CONCAT('%', :search, '%')) OR
               LOWER(COALESCE(p.barcode, '')) LIKE LOWER(CONCAT('%', :search, '%')))
          AND (:stockStatus IS NULL OR :stockStatus = '' OR :stockStatus = 'ALL' OR
               (:stockStatus = 'OUT_OF_STOCK' AND p.quantity = 0) OR
               (:stockStatus = 'LOW_STOCK' AND p.quantity > 0 AND p.quantity <= p.minStockLevel) OR
               (:stockStatus = 'IN_STOCK' AND p.quantity > p.minStockLevel))
        """)
    Page<Product> searchProducts(
        @Param("search") String search,
        @Param("categoryId") Long categoryId,
        @Param("supplierId") Long supplierId,
        @Param("stockStatus") String stockStatus,
        @Param("activeOnly") Boolean activeOnly,
        Pageable pageable
    );

    @Query("SELECT p FROM Product p JOIN FETCH p.category JOIN FETCH p.supplier WHERE p.active = true AND p.quantity > 0 AND p.quantity <= p.minStockLevel ORDER BY p.quantity ASC")
    List<Product> findLowStockProducts();

    @Query("SELECT p FROM Product p JOIN FETCH p.category JOIN FETCH p.supplier WHERE p.active = true AND p.quantity = 0 ORDER BY p.name ASC")
    List<Product> findOutOfStockProducts();

    @Query("SELECT COUNT(p) FROM Product p WHERE p.active = true AND p.quantity > 0 AND p.quantity <= p.minStockLevel")
    long countLowStockProducts();

    @Query("SELECT COUNT(p) FROM Product p WHERE p.active = true AND p.quantity = 0")
    long countOutOfStockProducts();

    @Query("SELECT COALESCE(SUM(p.quantity * p.purchasePrice), 0) FROM Product p WHERE p.active = true")
    BigDecimal calculateTotalStockCostValue();

    @Query("SELECT COALESCE(SUM(p.quantity * p.sellingPrice), 0) FROM Product p WHERE p.active = true")
    BigDecimal calculateTotalStockRetailValue();

    @Query("SELECT COALESCE(SUM(p.quantity), 0) FROM Product p WHERE p.active = true")
    long calculateTotalUnitsInStock();
}
