CREATE TABLE
    payments (
        id UUID NOT NULL,
        created_at TIMESTAMP(6)
        WITH
            TIME ZONE,
            updated_at TIMESTAMP(6)
        WITH
            TIME ZONE,
            amount NUMERIC(38, 2) NOT NULL,
            currency VARCHAR(255),
            order_id UUID NOT NULL,
            payment_method VARCHAR(255),
            status VARCHAR(255),
            transaction_ref VARCHAR(255),
            user_id UUID,
            version BIGINT,
            CONSTRAINT payments_pkey PRIMARY KEY (id),
            CONSTRAINT uk_payments_order_id UNIQUE (order_id),
            CONSTRAINT payments_status_check CHECK (
                status IN (
                    'PENDING',
                    'AUTHORIZED',
                    'CAPTURED',
                    'FAILED',
                    'REFUNDED'
                )
            )
    );