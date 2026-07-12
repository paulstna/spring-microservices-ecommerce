CREATE TABLE
    notifications (
        id UUID NOT NULL,
        created_at TIMESTAMP(6)
        WITH
            TIME ZONE,
            updated_at TIMESTAMP(6)
        WITH
            TIME ZONE,
            message VARCHAR(500) NOT NULL,
            order_id UUID NOT NULL,
            status VARCHAR(255) NOT NULL,
            type VARCHAR(255) NOT NULL,
            user_id UUID NOT NULL,
            version BIGINT NOT NULL,
            CONSTRAINT notifications_pkey PRIMARY KEY (id),
            CONSTRAINT uk_notifications_order_type UNIQUE (order_id, type),
            CONSTRAINT notifications_status_check CHECK (status IN ('SENT', 'FAILED')),
            CONSTRAINT notifications_type_check CHECK (type IN ('ORDER_CONFIRMED', 'ORDER_FAILED'))
    );