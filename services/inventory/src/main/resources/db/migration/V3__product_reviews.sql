-- Bloque 3: product reviews and denormalized rating on the catalog.

ALTER TABLE products
    ADD COLUMN average_rating DOUBLE PRECISION NOT NULL DEFAULT 0,
    ADD COLUMN review_count   INTEGER          NOT NULL DEFAULT 0;

CREATE TABLE reviews (
    id                UUID PRIMARY KEY,
    product_id        UUID NOT NULL,
    user_id           UUID NOT NULL,
    rating            INTEGER NOT NULL,
    title             VARCHAR(120),
    comment           VARCHAR(4000),
    verified_purchase BOOLEAN NOT NULL DEFAULT FALSE,
    created_at        TIMESTAMPTZ,
    updated_at        TIMESTAMPTZ,
    CONSTRAINT fk_reviews_product FOREIGN KEY (product_id)
        REFERENCES products (id) ON DELETE CASCADE,
    -- One review per user per product.
    CONSTRAINT uk_reviews_product_user UNIQUE (product_id, user_id),
    CONSTRAINT chk_reviews_rating CHECK (rating BETWEEN 1 AND 5)
);

CREATE INDEX idx_reviews_product ON reviews (product_id);
CREATE INDEX idx_products_rating ON products (average_rating);
