package com.paulstna.inventory.product.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductResponseDTO {

    private UUID id;
    private String name;
    private String description;
    private BigDecimal price;
    private BigDecimal compareAtPrice;
    private String category;
    private String brand;
    private String sku;
    private String slug;
    private Boolean featured;
    private Map<String, String> specs;
    private List<String> images;
    // Cover image (first of the gallery), kept for backward compatibility.
    private String imageUrl;
    private Boolean active;
    private Double averageRating;
    private Integer reviewCount;
    private Instant createdAt;
    private Instant updatedAt;
}
