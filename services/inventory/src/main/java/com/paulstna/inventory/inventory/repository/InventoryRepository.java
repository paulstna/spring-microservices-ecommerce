package com.paulstna.inventory.inventory.repository;

import com.paulstna.inventory.inventory.model.Inventory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface InventoryRepository extends JpaRepository<Inventory, UUID> {
    Optional<Inventory> findByProductId(UUID productId);

    Page<Inventory> findByAvailableStockLessThanEqual(Integer threshold, Pageable pageable);
}
