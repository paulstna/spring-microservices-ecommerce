package com.paulstna.inventory.product.service;

import com.paulstna.inventory.common.exception.ResourceNotFoundException;
import com.paulstna.inventory.product.dto.FacetDTO;
import com.paulstna.inventory.product.dto.PageResponseDTO;
import com.paulstna.inventory.product.dto.ProductFilterDTO;
import com.paulstna.inventory.product.dto.ProductRequestDTO;
import com.paulstna.inventory.product.dto.ProductResponseDTO;
import com.paulstna.inventory.product.model.Product;
import com.paulstna.inventory.product.repository.FacetCount;
import com.paulstna.inventory.product.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProductServiceImplTest {

    @Mock
    private ProductRepository productRepository;

    @InjectMocks
    private ProductServiceImpl productService;

    private UUID productId;
    private Product product;
    private ProductRequestDTO productRequest;

    @BeforeEach
    void setUp() {
        productId = UUID.randomUUID();

        product = new Product();
        product.setId(productId);
        product.setName("Camiseta Nike");
        product.setDescription("Camiseta deportiva");
        product.setPrice(new BigDecimal("29.99"));
        product.setCompareAtPrice(new BigDecimal("39.99"));
        product.setCategory("ropa");
        product.setBrand("Nike");
        product.setSku("SKU-NIKE0001");
        product.setSlug("camiseta-nike");
        product.setFeatured(false);
        product.setSpecs(Map.of("Material", "Algodón"));
        product.setImages(new ArrayList<>(List.of(
                "https://img.com/nike-1.jpg", "https://img.com/nike-2.jpg")));
        product.setActive(true);

        productRequest = ProductRequestDTO.builder()
                .name("Camiseta Nike")
                .description("Camiseta deportiva")
                .price(new BigDecimal("29.99"))
                .compareAtPrice(new BigDecimal("39.99"))
                .category("ropa")
                .brand("Nike")
                .specs(Map.of("Material", "Algodón"))
                .images(List.of("https://img.com/nike-1.jpg", "https://img.com/nike-2.jpg"))
                .build();
    }

    // ─── searchProducts ────────────────────────────────────────────────────────

    @Test
    @SuppressWarnings("unchecked")
    void searchProducts_returnsPagedResponse() {
        when(productRepository.findAll(any(Specification.class), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(product), PageRequest.of(0, 20), 1));

        PageResponseDTO<ProductResponseDTO> result = productService.searchProducts(
                ProductFilterDTO.builder().build(), 0, 20, null);

        assertThat(result.content()).hasSize(1);
        assertThat(result.totalElements()).isEqualTo(1);
        assertThat(result.totalPages()).isEqualTo(1);
        assertThat(result.hasNext()).isFalse();

        ProductResponseDTO first = result.content().getFirst();
        assertThat(first.getName()).isEqualTo("Camiseta Nike");
        assertThat(first.getBrand()).isEqualTo("Nike");
        assertThat(first.getSpecs()).containsEntry("Material", "Algodón");
        assertThat(first.getImages()).hasSize(2);
        assertThat(first.getImageUrl()).isEqualTo("https://img.com/nike-1.jpg"); // portada = primera imagen
    }

    @Test
    @SuppressWarnings("unchecked")
    void searchProducts_appliesWhitelistedSort() {
        ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        when(productRepository.findAll(any(Specification.class), pageableCaptor.capture()))
                .thenReturn(new PageImpl<>(List.of()));

        productService.searchProducts(ProductFilterDTO.builder().build(), 0, 20, "price,desc");

        Sort.Order order = pageableCaptor.getValue().getSort().getOrderFor("price");
        assertThat(order).isNotNull();
        assertThat(order.getDirection()).isEqualTo(Sort.Direction.DESC);
    }

    @Test
    @SuppressWarnings("unchecked")
    void searchProducts_fallsBackToDefaultSort_whenSortFieldNotAllowed() {
        ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        when(productRepository.findAll(any(Specification.class), pageableCaptor.capture()))
                .thenReturn(new PageImpl<>(List.of()));

        productService.searchProducts(ProductFilterDTO.builder().build(), 0, 20, "sku,asc");

        Sort.Order order = pageableCaptor.getValue().getSort().getOrderFor("createdAt");
        assertThat(order).isNotNull();
        assertThat(order.getDirection()).isEqualTo(Sort.Direction.DESC);
    }

    @Test
    @SuppressWarnings("unchecked")
    void searchProducts_capsPageSize() {
        ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        when(productRepository.findAll(any(Specification.class), pageableCaptor.capture()))
                .thenReturn(new PageImpl<>(List.of()));

        productService.searchProducts(ProductFilterDTO.builder().build(), 0, 500, null);

        assertThat(pageableCaptor.getValue().getPageSize()).isEqualTo(100);
    }

    // ─── getProductById / getProductBySlug ─────────────────────────────────────

    @Test
    void getProductById_returnsProduct_whenExists() {
        when(productRepository.findByIdAndActiveTrue(productId)).thenReturn(Optional.of(product));

        ProductResponseDTO result = productService.getProductById(productId);

        assertThat(result.getId()).isEqualTo(productId);
        assertThat(result.getName()).isEqualTo("Camiseta Nike");
        assertThat(result.getSlug()).isEqualTo("camiseta-nike");
    }

    @Test
    void getProductById_throwsResourceNotFoundException_whenNotFound() {
        when(productRepository.findByIdAndActiveTrue(productId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> productService.getProductById(productId))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Product not found");
    }

    @Test
    void getProductBySlug_returnsProduct_whenExists() {
        when(productRepository.findBySlugAndActiveTrue("camiseta-nike")).thenReturn(Optional.of(product));

        ProductResponseDTO result = productService.getProductBySlug("camiseta-nike");

        assertThat(result.getId()).isEqualTo(productId);
    }

    @Test
    void getProductBySlug_throwsResourceNotFoundException_whenNotFound() {
        when(productRepository.findBySlugAndActiveTrue("no-existe")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> productService.getProductBySlug("no-existe"))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    // ─── getRelatedProducts ────────────────────────────────────────────────────

    @Test
    void getRelatedProducts_returnsProductsOfSameCategory() {
        Product related = new Product();
        related.setId(UUID.randomUUID());
        related.setName("Camiseta Adidas");
        related.setCategory("ropa");
        related.setActive(true);

        when(productRepository.findByIdAndActiveTrue(productId)).thenReturn(Optional.of(product));
        when(productRepository.findTop8ByCategoryAndActiveTrueAndIdNotOrderByCreatedAtDesc("ropa", productId))
                .thenReturn(List.of(related));

        List<ProductResponseDTO> result = productService.getRelatedProducts(productId);

        assertThat(result).hasSize(1);
        assertThat(result.getFirst().getName()).isEqualTo("Camiseta Adidas");
    }

    @Test
    void getRelatedProducts_throwsResourceNotFound_whenProductMissing() {
        when(productRepository.findByIdAndActiveTrue(productId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> productService.getRelatedProducts(productId))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    // ─── facets ────────────────────────────────────────────────────────────────

    @Test
    void getCategoryFacets_returnsValuesWithCounts() {
        when(productRepository.countActiveByCategory())
                .thenReturn(List.of(facet("ropa", 5), facet("electronica", 3)));

        List<FacetDTO> result = productService.getCategoryFacets();

        assertThat(result).containsExactly(
                new FacetDTO("ropa", 5), new FacetDTO("electronica", 3));
    }

    @Test
    void getBrandFacets_returnsValuesWithCounts() {
        when(productRepository.countActiveByBrand()).thenReturn(List.of(facet("Nike", 4)));

        List<FacetDTO> result = productService.getBrandFacets();

        assertThat(result).containsExactly(new FacetDTO("Nike", 4));
    }

    // ─── createProduct ─────────────────────────────────────────────────────────

    @Test
    void createProduct_generatesSlugAndSku_whenNotProvided() {
        when(productRepository.existsBySlug("camiseta-nike")).thenReturn(false);
        when(productRepository.existsBySku(anyString())).thenReturn(false);
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));

        ProductResponseDTO result = productService.createProduct(productRequest);

        assertThat(result.getSlug()).isEqualTo("camiseta-nike");
        assertThat(result.getSku()).startsWith("SKU-");
        assertThat(result.getImages()).hasSize(2);
        verify(productRepository).save(any(Product.class));
    }

    @Test
    void createProduct_appendsSuffix_whenSlugAlreadyExists() {
        when(productRepository.existsBySlug("camiseta-nike")).thenReturn(true);
        when(productRepository.existsBySlug("camiseta-nike-2")).thenReturn(false);
        when(productRepository.existsBySku(anyString())).thenReturn(false);
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));

        ProductResponseDTO result = productService.createProduct(productRequest);

        assertThat(result.getSlug()).isEqualTo("camiseta-nike-2");
    }

    @Test
    void createProduct_normalizesAccentsInGeneratedSlug() {
        ProductRequestDTO request = ProductRequestDTO.builder()
                .name("Cafetera De'Longhi Automática")
                .description("Cafetera")
                .price(new BigDecimal("399.99"))
                .category("hogar")
                .build();
        when(productRepository.existsBySlug("cafetera-de-longhi-automatica")).thenReturn(false);
        when(productRepository.existsBySku(anyString())).thenReturn(false);
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));

        ProductResponseDTO result = productService.createProduct(request);

        assertThat(result.getSlug()).isEqualTo("cafetera-de-longhi-automatica");
    }

    @Test
    void createProduct_honorsProvidedSlugAndSku() {
        ProductRequestDTO request = ProductRequestDTO.builder()
                .name("Camiseta Nike")
                .description("Camiseta deportiva")
                .price(new BigDecimal("29.99"))
                .category("ropa")
                .slug("nike-dri-fit")
                .sku("NIKE-001")
                .build();
        when(productRepository.existsBySlug("nike-dri-fit")).thenReturn(false);
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));

        ProductResponseDTO result = productService.createProduct(request);

        assertThat(result.getSlug()).isEqualTo("nike-dri-fit");
        assertThat(result.getSku()).isEqualTo("NIKE-001");
        verify(productRepository, never()).existsBySku(anyString());
    }

    // ─── updateProduct ─────────────────────────────────────────────────────────

    @Test
    void updateProduct_updatesFields_andKeepsSlugWhenNotProvided() {
        ProductRequestDTO updateRequest = ProductRequestDTO.builder()
                .name("Camiseta Adidas")
                .description("Camiseta deportiva actualizada")
                .price(new BigDecimal("39.99"))
                .category("ropa")
                .brand("Adidas")
                .images(List.of("https://img.com/adidas.jpg"))
                .build();

        when(productRepository.findByIdAndActiveTrue(productId)).thenReturn(Optional.of(product));
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));

        ProductResponseDTO result = productService.updateProduct(productId, updateRequest);

        assertThat(result.getName()).isEqualTo("Camiseta Adidas");
        assertThat(result.getBrand()).isEqualTo("Adidas");
        assertThat(result.getSlug()).isEqualTo("camiseta-nike"); // no cambia sin pedido explícito
        assertThat(result.getImages()).containsExactly("https://img.com/adidas.jpg");
        verify(productRepository, never()).existsBySlug(anyString());
    }

    @Test
    void updateProduct_changesSlug_whenExplicitlyProvided() {
        ProductRequestDTO updateRequest = ProductRequestDTO.builder()
                .name("Camiseta Nike")
                .description("Camiseta deportiva")
                .price(new BigDecimal("29.99"))
                .category("ropa")
                .slug("camiseta-nike-dri-fit")
                .build();

        when(productRepository.findByIdAndActiveTrue(productId)).thenReturn(Optional.of(product));
        when(productRepository.existsBySlug("camiseta-nike-dri-fit")).thenReturn(false);
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));

        ProductResponseDTO result = productService.updateProduct(productId, updateRequest);

        assertThat(result.getSlug()).isEqualTo("camiseta-nike-dri-fit");
    }

    @Test
    void updateProduct_throwsResourceNotFoundException_whenNotFound() {
        when(productRepository.findByIdAndActiveTrue(productId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> productService.updateProduct(productId, productRequest))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    // ─── deleteProduct ─────────────────────────────────────────────────────────

    @Test
    void deleteProduct_setsActiveFalse() {
        when(productRepository.findByIdAndActiveTrue(productId)).thenReturn(Optional.of(product));
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));

        productService.deleteProduct(productId);

        assertThat(product.getActive()).isFalse();
        verify(productRepository).save(product);
    }

    @Test
    void deleteProduct_throwsResourceNotFoundException_whenNotFound() {
        when(productRepository.findByIdAndActiveTrue(productId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> productService.deleteProduct(productId))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    // ─── admin back-office ─────────────────────────────────────────────────────

    @Test
    void activateProduct_restoresSoftDeletedProduct() {
        product.setActive(false);
        // findById (not the active-only lookup) so an inactive product can be found.
        when(productRepository.findById(productId)).thenReturn(Optional.of(product));
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));

        ProductResponseDTO result = productService.activateProduct(productId);

        assertThat(product.getActive()).isTrue();
        assertThat(result.getId()).isEqualTo(productId);
    }

    @Test
    void activateProduct_throwsResourceNotFoundException_whenNotFound() {
        when(productRepository.findById(productId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> productService.activateProduct(productId))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void listProductsForAdmin_returnsPagedResponseIncludingInactive() {
        when(productRepository.findAll(any(Specification.class), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(product)));

        PageResponseDTO<ProductResponseDTO> result = productService.listProductsForAdmin(
                ProductFilterDTO.builder().active(false).build(), 0, 20, null);

        assertThat(result.content()).hasSize(1);
        assertThat(result.content().getFirst().getId()).isEqualTo(productId);
    }

    // ─── getProductByIdOrThrow ─────────────────────────────────────────────────

    @Test
    void getProductByIdOrThrow_returnsProduct_whenActiveAndExists() {
        when(productRepository.findByIdAndActiveTrue(productId)).thenReturn(Optional.of(product));

        Product result = productService.getProductByIdOrThrow(productId);

        assertThat(result.getId()).isEqualTo(productId);
        assertThat(result.getActive()).isTrue();
    }

    @Test
    void getProductByIdOrThrow_throwsResourceNotFoundException_whenInactiveOrNotFound() {
        when(productRepository.findByIdAndActiveTrue(productId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> productService.getProductByIdOrThrow(productId))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Product not found");
    }

    private FacetCount facet(String value, long count) {
        return new FacetCount() {
            @Override
            public String getValue() {
                return value;
            }

            @Override
            public long getCount() {
                return count;
            }
        };
    }
}
