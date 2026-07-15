package com.paulstna.inventory.product.controller;

import com.paulstna.inventory.product.dto.FacetDTO;
import com.paulstna.inventory.product.dto.PageResponseDTO;
import com.paulstna.inventory.product.dto.ProductFilterDTO;
import com.paulstna.inventory.product.dto.ProductRequestDTO;
import com.paulstna.inventory.product.dto.ProductResponseDTO;
import com.paulstna.inventory.product.service.IProductService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
@RequestMapping(path = "/api/{version}/products", version = "v1")
public class ProductController {

    private final IProductService productService;

    @GetMapping
    public ResponseEntity<PageResponseDTO<ProductResponseDTO>> searchProducts(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String brand,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) Boolean inStock,
            @RequestParam(required = false) Boolean featured,
            @RequestParam(required = false) Double minRating,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String sort) {
        ProductFilterDTO filter = ProductFilterDTO.builder()
                .q(q)
                .category(category)
                .brand(brand)
                .minPrice(minPrice)
                .maxPrice(maxPrice)
                .inStock(inStock)
                .featured(featured)
                .minRating(minRating)
                .build();
        return ResponseEntity.ok(productService.searchProducts(filter, page, size, sort));
    }

    @GetMapping("/admin")
    public ResponseEntity<PageResponseDTO<ProductResponseDTO>> listProductsForAdmin(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String brand,
            @RequestParam(required = false) Boolean active,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String sort) {
        ProductFilterDTO filter = ProductFilterDTO.builder()
                .q(q)
                .category(category)
                .brand(brand)
                .active(active)
                .build();
        return ResponseEntity.ok(productService.listProductsForAdmin(filter, page, size, sort));
    }

    @GetMapping("/categories")
    public ResponseEntity<List<FacetDTO>> getCategories(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId) {
        return ResponseEntity.ok(productService.getCategoryFacets());
    }

    @GetMapping("/brands")
    public ResponseEntity<List<FacetDTO>> getBrands(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId) {
        return ResponseEntity.ok(productService.getBrandFacets());
    }

    @GetMapping("/{productId}")
    public ResponseEntity<ProductResponseDTO> getProductById(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @PathVariable UUID productId) {
        return ResponseEntity.ok(productService.getProductById(productId));
    }

    @GetMapping("/slug/{slug}")
    public ResponseEntity<ProductResponseDTO> getProductBySlug(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @PathVariable String slug) {
        return ResponseEntity.ok(productService.getProductBySlug(slug));
    }

    @GetMapping("/{productId}/related")
    public ResponseEntity<List<ProductResponseDTO>> getRelatedProducts(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @PathVariable UUID productId) {
        return ResponseEntity.ok(productService.getRelatedProducts(productId));
    }

    @PostMapping
    public ResponseEntity<ProductResponseDTO> createProduct(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @RequestBody @Valid ProductRequestDTO productRequestDTO) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(productService.createProduct(productRequestDTO));
    }

    @PutMapping("/{productId}")
    public ResponseEntity<ProductResponseDTO> updateProduct(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @RequestHeader("X-paulstna-User-ID") UUID userId,
            @PathVariable UUID productId,
            @RequestBody @Valid ProductRequestDTO productRequest) {
        return ResponseEntity.ok(productService.updateProduct(productId, productRequest));
    }

    @PutMapping("/{productId}/activate")
    public ResponseEntity<ProductResponseDTO> activateProduct(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @RequestHeader("X-paulstna-User-ID") UUID userId,
            @PathVariable UUID productId) {
        return ResponseEntity.ok(productService.activateProduct(productId));
    }

    @DeleteMapping("/{productId}")
    public ResponseEntity<Void> deleteProduct(
            @RequestHeader("X-paulstna-Correlation-ID") String correlationId,
            @RequestHeader("X-paulstna-User-ID") UUID userId,
            @PathVariable UUID productId) {
        productService.deleteProduct(productId);
        return ResponseEntity.noContent().build();
    }
}
