package com.paulstna.inventory.product.repository;

import com.paulstna.inventory.product.model.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ProductRepository extends JpaRepository<Product, UUID>, JpaSpecificationExecutor<Product> {

    Optional<Product> findByIdAndActiveTrue(UUID productId);

    Optional<Product> findBySlugAndActiveTrue(String slug);

    boolean existsBySlug(String slug);

    boolean existsBySku(String sku);

    List<Product> findTop8ByCategoryAndActiveTrueAndIdNotOrderByCreatedAtDesc(String category, UUID productId);

    @Query("""
            select p.category as value, count(p) as count
            from Product p
            where p.active = true and p.category is not null
            group by p.category
            order by count(p) desc
            """)
    List<FacetCount> countActiveByCategory();

    @Query("""
            select p.brand as value, count(p) as count
            from Product p
            where p.active = true and p.brand is not null
            group by p.brand
            order by count(p) desc
            """)
    List<FacetCount> countActiveByBrand();
}
