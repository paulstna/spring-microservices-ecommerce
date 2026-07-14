package com.paulstna.inventory.product.repository;

import com.paulstna.inventory.inventory.model.Inventory;
import com.paulstna.inventory.product.dto.ProductFilterDTO;
import com.paulstna.inventory.product.model.Product;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Runs against the embedded H2 database (Flyway off: the SQL migrations are
 * PostgreSQL-specific; the schema is generated from the entities, like in dev).
 */
@DataJpaTest(properties = "spring.flyway.enabled=false")
class ProductRepositoryTest {

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private TestEntityManager entityManager;

    private Product camiseta;
    private Product laptop;

    @BeforeEach
    void setUp() {
        camiseta = product("Camiseta Nike Dri-FIT", "Nike", "ropa", "29.99",
                "camiseta-nike", "SKU-1", false, true,
                Map.of("Material", "Algodón", "Corte", "Regular"),
                List.of("https://img.com/nike-1.jpg", "https://img.com/nike-2.jpg"));
        laptop = product("Laptop Lenovo ThinkPad", "Lenovo", "computacion", "1449.00",
                "laptop-lenovo", "SKU-2", true, true,
                Map.of("RAM", "32 GB"),
                List.of("https://img.com/thinkpad.jpg"));
        // Inactive product: must never show up in catalog queries or facets.
        product("Descontinuado", "Nike", "ropa", "9.99",
                "descontinuado", "SKU-3", false, false, Map.of(), List.of());
        entityManager.flush();
        entityManager.clear();
    }

    @Test
    void persistsAndReloadsSpecsAndOrderedImages() {
        Product reloaded = entityManager.find(Product.class, camiseta.getId());

        assertThat(reloaded.getSpecs())
                .containsEntry("Material", "Algodón")
                .containsEntry("Corte", "Regular");
        assertThat(reloaded.getImages())
                .containsExactly("https://img.com/nike-1.jpg", "https://img.com/nike-2.jpg");
    }

    @Test
    void specification_filtersByBrandCaseInsensitive() {
        Page<Product> result = search(ProductFilterDTO.builder().brand("nike").build());

        assertThat(result.getContent())
                .extracting(Product::getId)
                .containsExactly(camiseta.getId()); // el inactivo de Nike queda fuera
    }

    @Test
    void specification_filtersByTextQueryOnNameDescriptionAndBrand() {
        Page<Product> result = search(ProductFilterDTO.builder().q("lenovo").build());

        assertThat(result.getContent())
                .extracting(Product::getId)
                .containsExactly(laptop.getId());
    }

    @Test
    void specification_filtersByPriceRangeAndFeatured() {
        Page<Product> byPrice = search(ProductFilterDTO.builder()
                .minPrice(new BigDecimal("100")).maxPrice(new BigDecimal("2000")).build());
        Page<Product> byFeatured = search(ProductFilterDTO.builder().featured(true).build());

        assertThat(byPrice.getContent()).extracting(Product::getId).containsExactly(laptop.getId());
        assertThat(byFeatured.getContent()).extracting(Product::getId).containsExactly(laptop.getId());
    }

    @Test
    void specification_filtersByStockAvailability() {
        Inventory inventory = new Inventory();
        inventory.setProductId(camiseta.getId());
        inventory.setTotalStock(10);
        inventory.setReservedStock(0);
        inventory.setAvailableStock(10);
        entityManager.persist(inventory);
        entityManager.flush();

        Page<Product> result = search(ProductFilterDTO.builder().inStock(true).build());

        assertThat(result.getContent())
                .extracting(Product::getId)
                .containsExactly(camiseta.getId());
    }

    @Test
    void facets_countOnlyActiveProducts() {
        List<FacetCount> categories = productRepository.countActiveByCategory();
        List<FacetCount> brands = productRepository.countActiveByBrand();

        assertThat(categories)
                .extracting(FacetCount::getValue, FacetCount::getCount)
                .containsExactlyInAnyOrder(
                        org.assertj.core.groups.Tuple.tuple("ropa", 1L),
                        org.assertj.core.groups.Tuple.tuple("computacion", 1L));
        assertThat(brands)
                .extracting(FacetCount::getValue, FacetCount::getCount)
                .containsExactlyInAnyOrder(
                        org.assertj.core.groups.Tuple.tuple("Nike", 1L),
                        org.assertj.core.groups.Tuple.tuple("Lenovo", 1L));
    }

    private Page<Product> search(ProductFilterDTO filter) {
        return productRepository.findAll(
                ProductSpecifications.fromFilter(filter), PageRequest.of(0, 20));
    }

    private Product product(String name, String brand, String category, String price,
                            String slug, String sku, boolean featured, boolean active,
                            Map<String, String> specs, List<String> images) {
        Product product = new Product();
        product.setName(name);
        product.setDescription(name + " - descripción de prueba");
        product.setPrice(new BigDecimal(price));
        product.setCategory(category);
        product.setBrand(brand);
        product.setSlug(slug);
        product.setSku(sku);
        product.setFeatured(featured);
        product.setActive(active);
        product.setAverageRating(0.0);
        product.setReviewCount(0);
        product.setSpecs(specs);
        product.setImages(new ArrayList<>(images));
        return entityManager.persist(product);
    }
}
