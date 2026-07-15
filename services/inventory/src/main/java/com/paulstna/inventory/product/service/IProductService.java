package com.paulstna.inventory.product.service;

import com.paulstna.inventory.product.dto.FacetDTO;
import com.paulstna.inventory.product.dto.PageResponseDTO;
import com.paulstna.inventory.product.dto.ProductFilterDTO;
import com.paulstna.inventory.product.dto.ProductRequestDTO;
import com.paulstna.inventory.product.dto.ProductResponseDTO;
import com.paulstna.inventory.product.model.Product;

import java.util.List;
import java.util.UUID;

public interface IProductService {

    PageResponseDTO<ProductResponseDTO> searchProducts(ProductFilterDTO filter, int page, int size, String sort);

    PageResponseDTO<ProductResponseDTO> listProductsForAdmin(ProductFilterDTO filter, int page, int size, String sort);

    ProductResponseDTO activateProduct(UUID productId);

    ProductResponseDTO getProductById(UUID productId);

    ProductResponseDTO getProductBySlug(String slug);

    List<ProductResponseDTO> getRelatedProducts(UUID productId);

    List<FacetDTO> getCategoryFacets();

    List<FacetDTO> getBrandFacets();

    ProductResponseDTO createProduct(ProductRequestDTO productRequestDTO);

    ProductResponseDTO updateProduct(UUID productId, ProductRequestDTO productRequest);

    void deleteProduct(UUID productId);

    Product getProductByIdOrThrow(UUID productId);
}
