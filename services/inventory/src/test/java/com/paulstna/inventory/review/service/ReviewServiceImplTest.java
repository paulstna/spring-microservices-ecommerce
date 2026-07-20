package com.paulstna.inventory.review.service;

import com.paulstna.inventory.common.exception.ForbiddenOperationException;
import com.paulstna.inventory.common.exception.ResourceAlreadyExistsException;
import com.paulstna.inventory.product.model.Product;
import com.paulstna.inventory.product.repository.ProductRepository;
import com.paulstna.inventory.product.service.IProductService;
import com.paulstna.inventory.review.client.OrderClient;
import com.paulstna.inventory.review.client.dto.PurchaseVerification;
import com.paulstna.inventory.review.dto.RatingSummaryDTO;
import com.paulstna.inventory.review.dto.ReviewRequestDTO;
import com.paulstna.inventory.review.dto.ReviewResponseDTO;
import com.paulstna.inventory.review.model.Review;
import com.paulstna.inventory.review.repository.RatingAggregate;
import com.paulstna.inventory.review.repository.RatingCount;
import com.paulstna.inventory.review.repository.ReviewRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ReviewServiceImplTest {

    @Mock
    private ReviewRepository reviewRepository;
    @Mock
    private ProductRepository productRepository;
    @Mock
    private IProductService productService;
    @Mock
    private OrderClient orderClient;

    @InjectMocks
    private ReviewServiceImpl reviewService;

    private static final UUID PRODUCT_ID = UUID.randomUUID();
    private static final UUID USER_ID = UUID.randomUUID();
    private static final String CORRELATION_ID = "test-corr";

    private ReviewRequestDTO request(int rating) {
        return ReviewRequestDTO.builder().rating(rating).title("Great").comment("Solid product").build();
    }

    private RatingAggregate aggregate(Double average, long count) {
        RatingAggregate agg = mock(RatingAggregate.class);
        when(agg.getAverage()).thenReturn(average);
        when(agg.getCount()).thenReturn(count);
        return agg;
    }

    private void stubRecompute(Double average, long count) {
        // Build the projection mock into a variable first: nesting a when() inside the
        // argument of another when().thenReturn() trips Mockito's UnfinishedStubbing.
        RatingAggregate agg = aggregate(average, count);
        when(reviewRepository.aggregateByProductId(PRODUCT_ID)).thenReturn(agg);
        when(productRepository.findById(PRODUCT_ID)).thenReturn(Optional.of(new Product()));
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void createReview_stampsVerifiedPurchase_whenOrderConfirmsIt() {
        when(reviewRepository.existsByProductIdAndUserId(PRODUCT_ID, USER_ID)).thenReturn(false);
        when(orderClient.verifyPurchase(anyString(), eq(USER_ID), eq(PRODUCT_ID)))
                .thenReturn(new PurchaseVerification(true));
        when(reviewRepository.save(any(Review.class))).thenAnswer(inv -> inv.getArgument(0));
        stubRecompute(5.0, 1);

        ReviewResponseDTO result = reviewService.createReview(PRODUCT_ID, USER_ID, request(5), CORRELATION_ID);

        assertThat(result.isVerifiedPurchase()).isTrue();
        assertThat(result.getRating()).isEqualTo(5);
    }

    @Test
    void createReview_rejectsReview_whenPurchaseNotVerified() {
        when(reviewRepository.existsByProductIdAndUserId(PRODUCT_ID, USER_ID)).thenReturn(false);
        when(orderClient.verifyPurchase(anyString(), any(), any()))
                .thenReturn(new PurchaseVerification(false));

        assertThatThrownBy(() -> reviewService.createReview(PRODUCT_ID, USER_ID, request(4), CORRELATION_ID))
                .isInstanceOf(ForbiddenOperationException.class);

        verify(reviewRepository, never()).save(any());
    }

    @Test
    void createReview_failsClosed_whenOrderServiceUnavailable() {
        when(reviewRepository.existsByProductIdAndUserId(PRODUCT_ID, USER_ID)).thenReturn(false);
        when(orderClient.verifyPurchase(anyString(), any(), any()))
                .thenThrow(new RuntimeException("order down"));

        // The purchase cannot be proven, so the review must be rejected, not saved unverified.
        assertThatThrownBy(() -> reviewService.createReview(PRODUCT_ID, USER_ID, request(4), CORRELATION_ID))
                .isInstanceOf(ForbiddenOperationException.class);

        verify(reviewRepository, never()).save(any());
    }

    @Test
    void createReview_rejectsDuplicate() {
        when(reviewRepository.existsByProductIdAndUserId(PRODUCT_ID, USER_ID)).thenReturn(true);

        assertThatThrownBy(() -> reviewService.createReview(PRODUCT_ID, USER_ID, request(5), CORRELATION_ID))
                .isInstanceOf(ResourceAlreadyExistsException.class);

        verify(reviewRepository, never()).save(any());
    }

    @Test
    void createReview_recomputesProductRating() {
        when(reviewRepository.existsByProductIdAndUserId(PRODUCT_ID, USER_ID)).thenReturn(false);
        when(orderClient.verifyPurchase(anyString(), any(), any())).thenReturn(new PurchaseVerification(true));
        when(reviewRepository.save(any(Review.class))).thenAnswer(inv -> inv.getArgument(0));
        // avg 4.333.. must be rounded to 4.3 and count propagated to the product.
        stubRecompute(4.333333, 3);

        reviewService.createReview(PRODUCT_ID, USER_ID, request(4), CORRELATION_ID);

        ArgumentCaptor<Product> captor = ArgumentCaptor.forClass(Product.class);
        verify(productRepository).save(captor.capture());
        assertThat(captor.getValue().getAverageRating()).isEqualTo(4.3);
        assertThat(captor.getValue().getReviewCount()).isEqualTo(3);
    }

    @Test
    void updateReview_rejectsWhenNotOwner() {
        Review someoneElse = Review.builder().id(UUID.randomUUID())
                .productId(PRODUCT_ID).userId(UUID.randomUUID()).rating(3).build();
        when(reviewRepository.findByIdAndProductId(someoneElse.getId(), PRODUCT_ID))
                .thenReturn(Optional.of(someoneElse));

        assertThatThrownBy(() -> reviewService.updateReview(PRODUCT_ID, someoneElse.getId(), USER_ID, request(1)))
                .isInstanceOf(ForbiddenOperationException.class);

        verify(reviewRepository, never()).save(any());
    }

    @Test
    void updateReview_savesAndRecomputes_whenOwner() {
        UUID reviewId = UUID.randomUUID();
        Review own = Review.builder().id(reviewId).productId(PRODUCT_ID).userId(USER_ID).rating(2).build();
        when(reviewRepository.findByIdAndProductId(reviewId, PRODUCT_ID)).thenReturn(Optional.of(own));
        when(reviewRepository.save(any(Review.class))).thenAnswer(inv -> inv.getArgument(0));
        stubRecompute(5.0, 1);

        ReviewResponseDTO result = reviewService.updateReview(PRODUCT_ID, reviewId, USER_ID, request(5));

        assertThat(result.getRating()).isEqualTo(5);
        verify(productRepository).save(any(Product.class));
    }

    @Test
    void deleteReview_recomputesToZero_whenLastReviewRemoved() {
        UUID reviewId = UUID.randomUUID();
        Review own = Review.builder().id(reviewId).productId(PRODUCT_ID).userId(USER_ID).rating(4).build();
        when(reviewRepository.findByIdAndProductId(reviewId, PRODUCT_ID)).thenReturn(Optional.of(own));
        stubRecompute(null, 0); // AVG over no rows is null -> average 0.0

        reviewService.deleteReview(PRODUCT_ID, reviewId, USER_ID);

        verify(reviewRepository).delete(own);
        ArgumentCaptor<Product> captor = ArgumentCaptor.forClass(Product.class);
        verify(productRepository).save(captor.capture());
        assertThat(captor.getValue().getAverageRating()).isEqualTo(0.0);
        assertThat(captor.getValue().getReviewCount()).isZero();
    }

    @Test
    void moderateDeleteReview_deletesAnyReviewWithoutOwnerCheck() {
        UUID reviewId = UUID.randomUUID();
        // A review written by someone other than USER_ID: moderation deletes it anyway.
        Review foreign = Review.builder().id(reviewId)
                .productId(PRODUCT_ID).userId(UUID.randomUUID()).rating(1).build();
        when(reviewRepository.findByIdAndProductId(reviewId, PRODUCT_ID)).thenReturn(Optional.of(foreign));
        stubRecompute(null, 0);

        reviewService.moderateDeleteReview(PRODUCT_ID, reviewId);

        verify(reviewRepository).delete(foreign);
        verify(productRepository).save(any(Product.class));
    }

    @Test
    void getSummary_fillsMissingStarsWithZero() {
        RatingCount fiveStars = mock(RatingCount.class);
        when(fiveStars.getRating()).thenReturn(5);
        when(fiveStars.getCount()).thenReturn(2L);
        RatingAggregate agg = aggregate(5.0, 2);
        when(reviewRepository.aggregateByProductId(PRODUCT_ID)).thenReturn(agg);
        when(reviewRepository.countGroupedByRating(PRODUCT_ID)).thenReturn(List.of(fiveStars));

        RatingSummaryDTO summary = reviewService.getSummary(PRODUCT_ID);

        assertThat(summary.average()).isEqualTo(5.0);
        assertThat(summary.count()).isEqualTo(2);
        assertThat(summary.distribution()).containsEntry(5, 2L)
                .containsEntry(4, 0L).containsEntry(3, 0L)
                .containsEntry(2, 0L).containsEntry(1, 0L);
    }
}
