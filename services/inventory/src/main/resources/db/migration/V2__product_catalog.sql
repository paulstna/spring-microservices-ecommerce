-- Bloque 2: enriched product catalog (brand, sku, slug, compare-at price, specs, images).

ALTER TABLE products
    ADD COLUMN brand VARCHAR(100),
    ADD COLUMN sku VARCHAR(64),
    ADD COLUMN slug VARCHAR(160),
    ADD COLUMN compare_at_price NUMERIC(38, 2),
    ADD COLUMN featured BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN specs JSONB;

ALTER TABLE products ALTER COLUMN description TYPE VARCHAR(4000);

CREATE TABLE product_images (
    product_id UUID NOT NULL,
    url VARCHAR(500) NOT NULL,
    sort_order INTEGER NOT NULL,
    CONSTRAINT product_images_pkey PRIMARY KEY (product_id, sort_order),
    CONSTRAINT fk_product_images_product FOREIGN KEY (product_id)
        REFERENCES products (id) ON DELETE CASCADE
);

-- Migrate the legacy single image into the gallery (as cover) and drop the old column.
INSERT INTO product_images (product_id, url, sort_order)
SELECT id, image_url, 0
FROM products
WHERE image_url IS NOT NULL;

ALTER TABLE products DROP COLUMN image_url;

-- Backfill slug/sku for pre-existing rows; the id suffix guarantees uniqueness.
UPDATE products
SET slug = regexp_replace(lower(name), '[^a-z0-9]+', '-', 'g') || '-' || substr(id::text, 1, 8)
WHERE slug IS NULL;

UPDATE products
SET sku = 'SKU-' || upper(substr(id::text, 1, 8))
WHERE sku IS NULL;

ALTER TABLE products ADD CONSTRAINT uk_products_sku UNIQUE (sku);
ALTER TABLE products ADD CONSTRAINT uk_products_slug UNIQUE (slug);

CREATE INDEX idx_products_category ON products (category);
CREATE INDEX idx_products_brand ON products (brand);
CREATE INDEX idx_products_price ON products (price);
CREATE INDEX idx_products_active ON products (active);
