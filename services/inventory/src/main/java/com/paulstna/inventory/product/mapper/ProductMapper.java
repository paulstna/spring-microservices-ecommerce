package com.paulstna.inventory.product.mapper;

import com.paulstna.inventory.product.dto.ProductRequestDTO;
import com.paulstna.inventory.product.dto.ProductResponseDTO;
import com.paulstna.inventory.product.model.Product;
import lombok.experimental.UtilityClass;

import java.util.List;

@UtilityClass
public class ProductMapper {

    public ProductResponseDTO toProductResponse(Product product) {
        List<String> images = product.getImages() == null ? List.of() : List.copyOf(product.getImages());
        return ProductResponseDTO.builder()
                .id(product.getId())
                .name(product.getName())
                .description(product.getDescription())
                .price(product.getPrice())
                .compareAtPrice(product.getCompareAtPrice())
                .category(product.getCategory())
                .brand(product.getBrand())
                .sku(product.getSku())
                .slug(product.getSlug())
                .featured(product.getFeatured())
                .specs(product.getSpecs())
                .images(images)
                .imageUrl(images.isEmpty() ? null : images.getFirst())
                .active(product.getActive())
                .averageRating(product.getAverageRating())
                .reviewCount(product.getReviewCount())
                .createdAt(product.getCreatedAt())
                .updatedAt(product.getUpdatedAt())
                .build();
    }

    // slug and sku are resolved by the service (uniqueness / generation rules).
    public Product toEntity(ProductRequestDTO dto, Product product) {
        product.setName(dto.getName());
        product.setDescription(dto.getDescription());
        product.setPrice(dto.getPrice());
        product.setCompareAtPrice(dto.getCompareAtPrice());
        product.setCategory(dto.getCategory());
        product.setBrand(dto.getBrand());
        product.setSpecs(dto.getSpecs());
        if (dto.getFeatured() != null) {
            product.setFeatured(dto.getFeatured());
        }
        product.getImages().clear();
        if (dto.getImages() != null) {
            product.getImages().addAll(dto.getImages());
        }
        return product;
    }
}
