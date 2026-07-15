package com.paulstna.inventory.product.service;

import com.paulstna.inventory.common.exception.ResourceNotFoundException;
import com.paulstna.inventory.product.dto.FacetDTO;
import com.paulstna.inventory.product.dto.PageResponseDTO;
import com.paulstna.inventory.product.dto.ProductFilterDTO;
import com.paulstna.inventory.product.dto.ProductRequestDTO;
import com.paulstna.inventory.product.dto.ProductResponseDTO;
import com.paulstna.inventory.product.mapper.ProductMapper;
import com.paulstna.inventory.product.model.Product;
import com.paulstna.inventory.product.repository.ProductRepository;
import com.paulstna.inventory.product.repository.ProductSpecifications;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.text.Normalizer;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ProductServiceImpl implements IProductService {

    private static final int MAX_PAGE_SIZE = 100;
    private static final int MAX_SLUG_LENGTH = 150;
    private static final Set<String> ALLOWED_SORT_FIELDS =
            Set.of("name", "price", "createdAt", "averageRating");
    private static final Sort DEFAULT_SORT = Sort.by(Sort.Direction.DESC, "createdAt");

    private final ProductRepository productRepository;

    @Override
    public PageResponseDTO<ProductResponseDTO> searchProducts(ProductFilterDTO filter,
                                                              int page, int size, String sort) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), clampSize(size), parseSort(sort));
        Page<Product> products = productRepository.findAll(ProductSpecifications.fromFilter(filter), pageable);
        return PageResponseDTO.from(products, ProductMapper::toProductResponse);
    }

    @Override
    public PageResponseDTO<ProductResponseDTO> listProductsForAdmin(ProductFilterDTO filter,
                                                                    int page, int size, String sort) {
        Pageable pageable = PageRequest.of(Math.max(page, 0), clampSize(size), parseSort(sort));
        Page<Product> products = productRepository.findAll(ProductSpecifications.fromAdminFilter(filter), pageable);
        return PageResponseDTO.from(products, ProductMapper::toProductResponse);
    }

    @Override
    public ProductResponseDTO activateProduct(UUID productId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));
        product.setActive(true);
        return ProductMapper.toProductResponse(productRepository.save(product));
    }

    @Override
    public ProductResponseDTO getProductById(UUID productId) {
        Product product = getProductByIdOrThrow(productId);
        return ProductMapper.toProductResponse(product);
    }

    @Override
    public ProductResponseDTO getProductBySlug(String slug) {
        return productRepository.findBySlugAndActiveTrue(slug)
                .map(ProductMapper::toProductResponse)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));
    }

    @Override
    public List<ProductResponseDTO> getRelatedProducts(UUID productId) {
        Product product = getProductByIdOrThrow(productId);
        return productRepository
                .findTop8ByCategoryAndActiveTrueAndIdNotOrderByCreatedAtDesc(product.getCategory(), productId)
                .stream()
                .map(ProductMapper::toProductResponse)
                .toList();
    }

    @Override
    public List<FacetDTO> getCategoryFacets() {
        return productRepository.countActiveByCategory().stream()
                .map(facet -> new FacetDTO(facet.getValue(), facet.getCount()))
                .toList();
    }

    @Override
    public List<FacetDTO> getBrandFacets() {
        return productRepository.countActiveByBrand().stream()
                .map(facet -> new FacetDTO(facet.getValue(), facet.getCount()))
                .toList();
    }

    @Override
    public ProductResponseDTO createProduct(ProductRequestDTO productRequestDTO) {
        Product product = ProductMapper.toEntity(productRequestDTO, new Product());
        product.setSlug(resolveSlug(productRequestDTO.getSlug(), productRequestDTO.getName()));
        product.setSku(hasText(productRequestDTO.getSku()) ? productRequestDTO.getSku() : generateSku());
        // A brand-new product has no reviews yet (Lombok @Builder.Default is not applied
        // by the no-args constructor, so initialize the denormalized rating explicitly).
        product.setAverageRating(0.0);
        product.setReviewCount(0);
        return ProductMapper.toProductResponse(productRepository.save(product));
    }

    @Override
    public ProductResponseDTO updateProduct(UUID productId, ProductRequestDTO productRequest) {
        Product product = getProductByIdOrThrow(productId);
        product = ProductMapper.toEntity(productRequest, product);
        // Slug is stable (it is the public product URL): only changed when explicitly requested.
        if (hasText(productRequest.getSlug()) && !productRequest.getSlug().equals(product.getSlug())) {
            product.setSlug(resolveSlug(productRequest.getSlug(), productRequest.getName()));
        }
        if (hasText(productRequest.getSku())) {
            product.setSku(productRequest.getSku());
        }
        return ProductMapper.toProductResponse(productRepository.save(product));
    }

    @Override
    public void deleteProduct(UUID productId) {
        Product product = getProductByIdOrThrow(productId);
        product.setActive(false);
        productRepository.save(product);
    }

    @Override
    public Product getProductByIdOrThrow(UUID productId) {
        return productRepository.findByIdAndActiveTrue(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found"));
    }

    private int clampSize(int size) {
        return Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
    }

    private Sort parseSort(String sort) {
        if (!hasText(sort)) {
            return DEFAULT_SORT;
        }
        String[] parts = sort.split(",");
        String field = parts[0].trim();
        if (!ALLOWED_SORT_FIELDS.contains(field)) {
            return DEFAULT_SORT;
        }
        Sort.Direction direction = parts.length > 1 && "desc".equalsIgnoreCase(parts[1].trim())
                ? Sort.Direction.DESC : Sort.Direction.ASC;
        return Sort.by(direction, field);
    }

    private String resolveSlug(String requestedSlug, String name) {
        String base = slugify(hasText(requestedSlug) ? requestedSlug : name);
        String candidate = base;
        int suffix = 2;
        while (productRepository.existsBySlug(candidate)) {
            candidate = base + "-" + suffix++;
        }
        return candidate;
    }

    private String generateSku() {
        String sku;
        do {
            sku = "SKU-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        } while (productRepository.existsBySku(sku));
        return sku;
    }

    private static String slugify(String input) {
        String withoutAccents = Normalizer.normalize(input, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "");
        String slug = withoutAccents.toLowerCase()
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-+|-+$)", "");
        return slug.length() > MAX_SLUG_LENGTH ? slug.substring(0, MAX_SLUG_LENGTH) : slug;
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
