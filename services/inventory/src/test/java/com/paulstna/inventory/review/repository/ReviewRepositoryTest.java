package com.paulstna.inventory.review.repository;

import com.paulstna.inventory.product.model.Product;
import com.paulstna.inventory.review.model.Review;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;

import java.math.BigDecimal;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@DataJpaTest(properties = "spring.flyway.enabled=false")
class ReviewRepositoryTest {

    @Autowired
    private ReviewRepository reviewRepository;

    @Autowired
    private TestEntityManager entityManager;

    private UUID productId;
    private final UUID userA = UUID.randomUUID();
    private final UUID userB = UUID.randomUUID();

    @BeforeEach
    void setUp() {
        productId = persistProduct();
        entityManager.persist(review(productId, userA, 5));
        entityManager.persist(review(productId, userB, 3));
        entityManager.flush();
        entityManager.clear();
    }

    @Test
    void aggregate_returnsAverageAndCount() {
        RatingAggregate aggregate = reviewRepository.aggregateByProductId(productId);

        assertThat(aggregate.getAverage()).isEqualTo(4.0); // (5 + 3) / 2
        assertThat(aggregate.getCount()).isEqualTo(2);
    }

    @Test
    void countGroupedByRating_returnsHistogram() {
        assertThat(reviewRepository.countGroupedByRating(productId))
                .extracting(RatingCount::getRating, RatingCount::getCount)
                .containsExactlyInAnyOrder(
                        org.assertj.core.groups.Tuple.tuple(5, 1L),
                        org.assertj.core.groups.Tuple.tuple(3, 1L));
    }

    @Test
    void findByProductIdAndRating_filtersByStar() {
        Page<Review> fiveStars = reviewRepository
                .findByProductIdAndRating(productId, 5, PageRequest.of(0, 10));

        assertThat(fiveStars.getContent())
                .extracting(Review::getUserId)
                .containsExactly(userA);
    }

    @Test
    void uniqueConstraint_preventsTwoReviewsFromSameUser() {
        assertThatThrownBy(() -> {
            reviewRepository.saveAndFlush(review(productId, userA, 1));
        }).isInstanceOf(DataIntegrityViolationException.class);
    }

    private Review review(UUID productId, UUID userId, int rating) {
        return Review.builder()
                .productId(productId)
                .userId(userId)
                .rating(rating)
                .comment("Review with " + rating + " stars")
                .verifiedPurchase(rating >= 4)
                .build();
    }

    private UUID persistProduct() {
        Product product = new Product();
        product.setName("Camiseta Nike");
        product.setDescription("Camiseta de prueba");
        product.setPrice(new BigDecimal("29.99"));
        product.setCategory("ropa");
        product.setBrand("Nike");
        product.setSlug("camiseta-nike");
        product.setSku("SKU-REVIEW-1");
        product.setFeatured(false);
        product.setActive(true);
        product.setAverageRating(0.0);
        product.setReviewCount(0);
        return entityManager.persist(product).getId();
    }
}
