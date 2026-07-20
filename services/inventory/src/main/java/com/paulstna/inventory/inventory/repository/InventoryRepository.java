package com.paulstna.inventory.inventory.repository;

import com.paulstna.inventory.inventory.model.Inventory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface InventoryRepository extends JpaRepository<Inventory, UUID> {
    Optional<Inventory> findByProductId(UUID productId);

    Page<Inventory> findByAvailableStockLessThanEqual(Integer threshold, Pageable pageable);

    // Admin overview search: inventory rows joined to their product by name.
    // The CAST keeps the optional lowStock parameter typed on PostgreSQL (see
    // the equivalent note in the order service's repository).
    @Query("""
            SELECT i FROM Inventory i, Product p
            WHERE p.id = i.productId
              AND LOWER(p.name) LIKE LOWER(CONCAT('%', :q, '%'))
              AND (CAST(:lowStock AS INTEGER) IS NULL OR i.availableStock <= :lowStock)
            """)
    Page<Inventory> searchByProductName(@Param("q") String q,
                                        @Param("lowStock") Integer lowStock,
                                        Pageable pageable);
}
