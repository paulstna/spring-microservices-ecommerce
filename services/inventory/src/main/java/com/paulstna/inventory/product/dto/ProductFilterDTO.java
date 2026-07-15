package com.paulstna.inventory.product.dto;

import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;

@Getter
@Builder
public class ProductFilterDTO {

    private final String q;
    private final String category;
    private final String brand;
    private final BigDecimal minPrice;
    private final BigDecimal maxPrice;
    private final Boolean inStock;
    private final Boolean featured;
    private final Double minRating;
    private final Boolean active; // admin-only: filter by activation state
}
