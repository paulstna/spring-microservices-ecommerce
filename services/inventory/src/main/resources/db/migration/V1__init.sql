CREATE TABLE
    products (
        id UUID NOT NULL,
        created_at TIMESTAMP(6)
        WITH
            TIME ZONE,
            updated_at TIMESTAMP(6)
        WITH
            TIME ZONE,
            active BOOLEAN,
            category VARCHAR(255),
            description VARCHAR(255),
            image_url VARCHAR(255),
            name VARCHAR(255),
            price NUMERIC(38, 2),
            CONSTRAINT products_pkey PRIMARY KEY (id)
    );

CREATE TABLE
    inventory (
        id UUID NOT NULL,
        created_at TIMESTAMP(6)
        WITH
            TIME ZONE,
            updated_at TIMESTAMP(6)
        WITH
            TIME ZONE,
            available_stock INTEGER,
            product_id UUID NOT NULL,
            reserved_stock INTEGER,
            total_stock INTEGER,
            version BIGINT,
            CONSTRAINT inventory_pkey PRIMARY KEY (id),
            CONSTRAINT uk_inventory_product_id UNIQUE (product_id)
    );

CREATE TABLE
    stock_reservations (
        id UUID NOT NULL,
        created_at TIMESTAMP(6)
        WITH
            TIME ZONE,
            updated_at TIMESTAMP(6)
        WITH
            TIME ZONE,
            order_id UUID NOT NULL,
            product_id UUID NOT NULL,
            quantity INTEGER NOT NULL,
            status VARCHAR(255),
            version BIGINT,
            CONSTRAINT stock_reservations_pkey PRIMARY KEY (id),
            CONSTRAINT uk_stock_reservations_order_product UNIQUE (order_id, product_id),
            CONSTRAINT stock_reservations_status_check CHECK (
                status IN (
                    'AVAILABLE',
                    'RESERVED',
                    'CONFIRMED',
                    'RELEASED',
                    'INSUFFICIENT'
                )
            )
    );