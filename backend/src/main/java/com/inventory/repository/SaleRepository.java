package com.inventory.repository;

import com.inventory.entity.Sale;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface SaleRepository extends JpaRepository<Sale, Long> {

    boolean existsByCustomerId(Long customerId);

    @Query("""
        SELECT DISTINCT s FROM Sale s
        JOIN FETCH s.customer c
        LEFT JOIN FETCH s.user u
        LEFT JOIN FETCH s.items i
        LEFT JOIN FETCH i.product pr
        WHERE s.id = :id
        """)
    Optional<Sale> findDetailedById(@Param("id") Long id);

    @Query(value = """
        SELECT s FROM Sale s
        JOIN FETCH s.customer c
        LEFT JOIN FETCH s.user u
        WHERE (:customerId IS NULL OR c.id = :customerId)
          AND (:startDate IS NULL OR s.saleDate >= :startDate)
          AND (:endDate IS NULL OR s.saleDate <= :endDate)
          AND (:search IS NULL OR :search = '' OR
               LOWER(s.invoiceNumber) LIKE LOWER(CONCAT('%', :search, '%')) OR
               LOWER(c.name) LIKE LOWER(CONCAT('%', :search, '%')) OR
               LOWER(c.phone) LIKE LOWER(CONCAT('%', :search, '%')))
        """,
        countQuery = """
        SELECT COUNT(s) FROM Sale s
        WHERE (:customerId IS NULL OR s.customer.id = :customerId)
          AND (:startDate IS NULL OR s.saleDate >= :startDate)
          AND (:endDate IS NULL OR s.saleDate <= :endDate)
          AND (:search IS NULL OR :search = '' OR
               LOWER(s.invoiceNumber) LIKE LOWER(CONCAT('%', :search, '%')) OR
               LOWER(s.customer.name) LIKE LOWER(CONCAT('%', :search, '%')) OR
               LOWER(s.customer.phone) LIKE LOWER(CONCAT('%', :search, '%')))
        """)
    Page<Sale> searchSales(
        @Param("search") String search,
        @Param("customerId") Long customerId,
        @Param("startDate") LocalDateTime startDate,
        @Param("endDate") LocalDateTime endDate,
        Pageable pageable
    );

    @Query("SELECT COALESCE(SUM(s.grandTotal), 0) FROM Sale s")
    BigDecimal sumTotalRevenue();

    @Query("SELECT COALESCE(SUM(s.grandTotal), 0) FROM Sale s WHERE s.saleDate >= :startDate AND s.saleDate <= :endDate")
    BigDecimal sumRevenueBetween(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);

    @Query("SELECT s FROM Sale s JOIN FETCH s.customer ORDER BY s.saleDate DESC")
    List<Sale> findRecentSales(Pageable pageable);

    @Query("SELECT s FROM Sale s JOIN FETCH s.customer WHERE (:customerId IS NULL OR s.customer.id = :customerId) AND (:startDate IS NULL OR s.saleDate >= :startDate) AND (:endDate IS NULL OR s.saleDate <= :endDate) ORDER BY s.saleDate DESC")
    List<Sale> findForReport(@Param("customerId") Long customerId, @Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);

    List<Sale> findByCustomerIdOrderBySaleDateDesc(Long customerId);
}
