package com.paulstna.inventory.product.dto;

import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.validator.constraints.URL;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductRequestDTO {

    @NotBlank(message = "Name is required")
    @Size(min = 2, max = 100, message = "Name must be between 2 and 100 characters")
    private String name;

    @NotBlank(message = "Description is required")
    @Size(max = 4000, message = "Description must not exceed 4000 characters")
    private String description;

    @NotNull(message = "Price is required")
    @DecimalMin(value = "0.01", message = "Price must be greater than 0")
    @Digits(integer = 10, fraction = 2, message = "Price format is invalid")
    private BigDecimal price;

    @DecimalMin(value = "0.01", message = "Compare-at price must be greater than 0")
    @Digits(integer = 10, fraction = 2, message = "Compare-at price format is invalid")
    private BigDecimal compareAtPrice;

    @NotBlank(message = "Category is required")
    @Size(max = 100, message = "Category must not exceed 100 characters")
    private String category;

    @Size(max = 100, message = "Brand must not exceed 100 characters")
    private String brand;

    @Size(max = 64, message = "SKU must not exceed 64 characters")
    private String sku;

    @Size(max = 150, message = "Slug must not exceed 150 characters")
    @Pattern(regexp = "[a-z0-9]+(-[a-z0-9]+)*",
            message = "Slug must contain only lowercase letters, numbers and hyphens")
    private String slug;

    private Boolean featured;

    @Size(max = 30, message = "A product cannot have more than 30 specs")
    private Map<@NotBlank @Size(max = 50) String, @NotBlank @Size(max = 255) String> specs;

    @Size(max = 10, message = "A product cannot have more than 10 images")
    private List<@NotBlank @URL(message = "Image URL is invalid") @Size(max = 500) String> images;

    @AssertTrue(message = "Compare-at price must be greater than the price")
    private boolean isCompareAtPriceGreaterThanPrice() {
        return compareAtPrice == null || price == null || compareAtPrice.compareTo(price) > 0;
    }
}
