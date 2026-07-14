package com.paulstna.inventory.review.repository;

/** Projection for the AVG/COUNT rollup of a product's reviews. */
public interface RatingAggregate {
    Double getAverage();

    long getCount();
}
