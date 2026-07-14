package com.paulstna.inventory.review.repository;

import com.paulstna.inventory.review.model.Review;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ReviewRepository extends JpaRepository<Review, UUID> {

    boolean existsByProductIdAndUserId(UUID productId, UUID userId);

    Optional<Review> findByIdAndProductId(UUID id, UUID productId);

    Page<Review> findByProductId(UUID productId, Pageable pageable);

    Page<Review> findByProductIdAndRating(UUID productId, int rating, Pageable pageable);

    @Query("SELECT AVG(r.rating) AS average, COUNT(r) AS count FROM Review r WHERE r.productId = :productId")
    RatingAggregate aggregateByProductId(@Param("productId") UUID productId);

    @Query("SELECT r.rating AS rating, COUNT(r) AS count FROM Review r "
            + "WHERE r.productId = :productId GROUP BY r.rating")
    List<RatingCount> countGroupedByRating(@Param("productId") UUID productId);
}
