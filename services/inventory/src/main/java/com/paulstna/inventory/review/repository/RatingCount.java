package com.paulstna.inventory.review.repository;

/** Projection for the star histogram: how many reviews gave a given rating. */
public interface RatingCount {
    int getRating();

    long getCount();
}
