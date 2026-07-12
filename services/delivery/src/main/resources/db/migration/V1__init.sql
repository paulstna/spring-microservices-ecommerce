CREATE TABLE
    deliveries (
        id UUID NOT NULL,
        created_at TIMESTAMP(6)
        WITH
            TIME ZONE,
            updated_at TIMESTAMP(6)
        WITH
            TIME ZONE,
            carrier VARCHAR(255),
            city VARCHAR(255),
            country VARCHAR(255),
            estimated_delivery_date TIMESTAMP(6)
        WITH
            TIME ZONE,
            order_id UUID NOT NULL,
            postal_code VARCHAR(255),
            recipient_name VARCHAR(255),
            state VARCHAR(255),
            status VARCHAR(255),
            street VARCHAR(255),
            tracking_number VARCHAR(255),
            user_id UUID,
            version BIGINT,
            CONSTRAINT deliveries_pkey PRIMARY KEY (id),
            CONSTRAINT uk_deliveries_order_id UNIQUE (order_id),
            CONSTRAINT deliveries_status_check CHECK (
                status IN ('PENDING', 'CREATED', 'FAILED', 'CANCELLED')
            )
    );