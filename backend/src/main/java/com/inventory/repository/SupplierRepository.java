package com.inventory.repository;

import com.inventory.entity.Supplier;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SupplierRepository extends JpaRepository<Supplier, Long> {
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);

    @Query("""
        SELECT s FROM Supplier s
        WHERE (:search IS NULL OR :search = '' OR
               LOWER(s.supplierName) LIKE LOWER(CONCAT('%', :search, '%')) OR
               LOWER(s.companyName) LIKE LOWER(CONCAT('%', :search, '%')) OR
               LOWER(s.email) LIKE LOWER(CONCAT('%', :search, '%')) OR
               LOWER(s.phone) LIKE LOWER(CONCAT('%', :search, '%')))
        """)
    Page<Supplier> searchSuppliers(@Param("search") String search, Pageable pageable);
}
