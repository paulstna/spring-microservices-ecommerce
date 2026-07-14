package com.paulstna.inventory.product.model;

import com.paulstna.inventory.audit.Auditable;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.Fetch;
import org.hibernate.annotations.FetchMode;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "products")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Product extends Auditable {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private String name;

    @Column(length = 4000)
    private String description;

    private BigDecimal price;

    private BigDecimal compareAtPrice;

    private String category;

    @Column(length = 100)
    private String brand;

    @Column(unique = true, length = 64)
    private String sku;

    @Column(unique = true, length = 160)
    private String slug;

    @Builder.Default
    @Column(nullable = false)
    private Boolean featured = false;

    @JdbcTypeCode(SqlTypes.JSON)
    private Map<String, String> specs;

    // Ordered gallery; the first image is the product cover.
    @ElementCollection
    @CollectionTable(name = "product_images", joinColumns = @JoinColumn(name = "product_id"))
    @OrderColumn(name = "sort_order")
    @Column(name = "url", nullable = false, length = 500)
    @Fetch(FetchMode.SUBSELECT)
    @Builder.Default
    private List<String> images = new ArrayList<>();

    @Builder.Default
    private Boolean active = true;

    // Denormalized rating: kept in sync by the review module so the catalog can
    // show/sort/filter by stars without cross-module aggregation on every query.
    @Builder.Default
    @Column(nullable = false)
    private Double averageRating = 0.0;

    @Builder.Default
    @Column(nullable = false)
    private Integer reviewCount = 0;
}
