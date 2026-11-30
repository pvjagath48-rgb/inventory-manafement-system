package com.inventory.repository;

import com.inventory.entity.SaleItem;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface SaleItemRepository extends JpaRepository<SaleItem, Long> {

    boolean existsByProductId(Long productId);

    @Query("""
        SELECT si.product.id, si.product.name, si.product.sku,
               COALESCE(SUM(si.quantity), 0), COALESCE(SUM(si.subtotal), 0)
        FROM SaleItem si
        GROUP BY si.product.id, si.product.name, si.product.sku
        ORDER BY SUM(si.quantity) DESC
        """)
    List<Object[]> findTopSellingProducts(Pageable pageable);
}
