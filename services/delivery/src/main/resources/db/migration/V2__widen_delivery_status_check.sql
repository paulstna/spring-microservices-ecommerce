-- V1 pinned deliveries_status_check to the four statuses the enum had at the time
-- (PENDING, CREATED, FAILED, CANCELLED). DeliveryStatus has grown since, so Postgres
-- rejected every real transition: PREPARING, SHIPPED, IN_TRANSIT and DELIVERED.
--
-- This only ever failed on Postgres. H2 builds its schema from the entities and never
-- gets this constraint, and Hibernate's ddl-auto=validate compares columns and types,
-- not check constraints -- so nothing caught the drift before it hit the database.
ALTER TABLE deliveries DROP CONSTRAINT IF EXISTS deliveries_status_check;

ALTER TABLE deliveries
    ADD CONSTRAINT deliveries_status_check CHECK (
        status IN (
            'PENDING',
            'CREATED',
            'PREPARING',
            'SHIPPED',
            'IN_TRANSIT',
            'DELIVERED',
            'FAILED',
            'CANCELLED'
        )
    );
