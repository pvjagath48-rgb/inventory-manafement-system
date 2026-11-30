package com.inventory.repository;

import com.inventory.entity.MovementType;
import com.inventory.entity.StockMovement;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;

public interface StockMovementRepository extends JpaRepository<StockMovement, Long> {

    boolean existsByProductId(Long productId);

    @Query(value = """
        SELECT sm FROM StockMovement sm
        JOIN FETCH sm.product p
        LEFT JOIN FETCH sm.performedBy u
        WHERE (:productId IS NULL OR p.id = :productId)
          AND (:movementType IS NULL OR sm.movementType = :movementType)
          AND (:startDate IS NULL OR sm.createdAt >= :startDate)
          AND (:endDate IS NULL OR sm.createdAt <= :endDate)
        """,
        countQuery = """
        SELECT COUNT(sm) FROM StockMovement sm
        WHERE (:productId IS NULL OR sm.product.id = :productId)
          AND (:movementType IS NULL OR sm.movementType = :movementType)
          AND (:startDate IS NULL OR sm.createdAt >= :startDate)
          AND (:endDate IS NULL OR sm.createdAt <= :endDate)
        """)
    Page<StockMovement> searchMovements(
        @Param("productId") Long productId,
        @Param("movementType") MovementType movementType,
        @Param("startDate") Instant startDate,
        @Param("endDate") Instant endDate,
        Pageable pageable
    );
}
