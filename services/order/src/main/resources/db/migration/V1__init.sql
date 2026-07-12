CREATE TABLE
    orders (
        id UUID NOT NULL,
        created_at TIMESTAMP(6)
        WITH
            TIME ZONE,
            updated_at TIMESTAMP(6)
        WITH
            TIME ZONE,
            city VARCHAR(255),
            country VARCHAR(255),
            currency VARCHAR(255),
            failure_reason VARCHAR(255),
            payment_method VARCHAR(255),
            postal_code VARCHAR(255),
            recipient_name VARCHAR(255),
            state VARCHAR(255),
            status VARCHAR(255) NOT NULL,
            street VARCHAR(255),
            total_amount NUMERIC(38, 2) NOT NULL,
            user_id UUID NOT NULL,
            version BIGINT,
            CONSTRAINT orders_pkey PRIMARY KEY (id),
            CONSTRAINT orders_failure_reason_check CHECK (
                failure_reason IN (
                    'OUT_OF_STOCK',
                    'PAYMENT_FAILED',
                    'DELIVERY_FAILED',
                    'SAGA_ERROR'
                )
            ),
            CONSTRAINT orders_status_check CHECK (
                status IN (
                    'CREATED',
                    'INVENTORY_RESERVED',
                    'PAYMENT_CHARGED',
                    'CONFIRMED',
                    'FAILED',
                    'CANCELLED'
                )
            )
    );

CREATE TABLE
    order_items (
        id UUID NOT NULL,
        created_at TIMESTAMP(6)
        WITH
            TIME ZONE,
            updated_at TIMESTAMP(6)
        WITH
            TIME ZONE,
            product_id UUID NOT NULL,
            product_name VARCHAR(255),
            quantity INTEGER NOT NULL,
            subtotal NUMERIC(38, 2) NOT NULL,
            unit_price NUMERIC(38, 2) NOT NULL,
            order_id UUID NOT NULL,
            CONSTRAINT order_items_pkey PRIMARY KEY (id),
            CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders (id)
    );