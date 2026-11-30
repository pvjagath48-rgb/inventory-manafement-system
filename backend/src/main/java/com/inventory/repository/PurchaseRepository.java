package com.inventory.repository;

import com.inventory.entity.Purchase;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface PurchaseRepository extends JpaRepository<Purchase, Long> {

    boolean existsBySupplierId(Long supplierId);

    @Query("""
        SELECT DISTINCT p FROM Purchase p
        JOIN FETCH p.supplier s
        LEFT JOIN FETCH p.user u
        LEFT JOIN FETCH p.items i
        LEFT JOIN FETCH i.product pr
        WHERE p.id = :id
        """)
    Optional<Purchase> findDetailedById(@Param("id") Long id);

    @Query(value = """
        SELECT p FROM Purchase p
        JOIN FETCH p.supplier s
        LEFT JOIN FETCH p.user u
        WHERE (:supplierId IS NULL OR s.id = :supplierId)
          AND (:startDate IS NULL OR p.purchaseDate >= :startDate)
          AND (:endDate IS NULL OR p.purchaseDate <= :endDate)
          AND (:search IS NULL OR :search = '' OR
               LOWER(p.purchaseNumber) LIKE LOWER(CONCAT('%', :search, '%')) OR
               LOWER(s.companyName) LIKE LOWER(CONCAT('%', :search, '%')) OR
               LOWER(s.supplierName) LIKE LOWER(CONCAT('%', :search, '%')))
        """,
        countQuery = """
        SELECT COUNT(p) FROM Purchase p
        WHERE (:supplierId IS NULL OR p.supplier.id = :supplierId)
          AND (:startDate IS NULL OR p.purchaseDate >= :startDate)
          AND (:endDate IS NULL OR p.purchaseDate <= :endDate)
          AND (:search IS NULL OR :search = '' OR
               LOWER(p.purchaseNumber) LIKE LOWER(CONCAT('%', :search, '%')) OR
               LOWER(p.supplier.companyName) LIKE LOWER(CONCAT('%', :search, '%')) OR
               LOWER(p.supplier.supplierName) LIKE LOWER(CONCAT('%', :search, '%')))
        """)
    Page<Purchase> searchPurchases(
        @Param("search") String search,
        @Param("supplierId") Long supplierId,
        @Param("startDate") LocalDateTime startDate,
        @Param("endDate") LocalDateTime endDate,
        Pageable pageable
    );

    @Query("SELECT COALESCE(SUM(p.totalAmount), 0) FROM Purchase p")
    BigDecimal sumTotalPurchaseAmount();

    @Query("SELECT COALESCE(SUM(p.totalAmount), 0) FROM Purchase p WHERE p.purchaseDate >= :startDate AND p.purchaseDate <= :endDate")
    BigDecimal sumPurchaseAmountBetween(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);

    @Query("SELECT p FROM Purchase p JOIN FETCH p.supplier ORDER BY p.purchaseDate DESC")
    List<Purchase> findRecentPurchases(Pageable pageable);

    @Query("SELECT p FROM Purchase p JOIN FETCH p.supplier WHERE (:startDate IS NULL OR p.purchaseDate >= :startDate) AND (:endDate IS NULL OR p.purchaseDate <= :endDate) AND (:supplierId IS NULL OR p.supplier.id = :supplierId) ORDER BY p.purchaseDate DESC")
    List<Purchase> findForReport(@Param("supplierId") Long supplierId, @Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);
}
