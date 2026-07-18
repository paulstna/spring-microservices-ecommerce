-- V1 pinned the notification types to the two the service knew at the time. Adding a value
-- to the Java enum is not enough: PostgreSQL rejects the insert, and nothing catches it
-- earlier because ddl-auto: validate checks columns and types but not check constraints,
-- and the development H2 database never had the constraint at all.
ALTER TABLE notifications DROP CONSTRAINT notifications_type_check;

ALTER TABLE notifications
    ADD CONSTRAINT notifications_type_check CHECK (
        type IN ('ORDER_CONFIRMED', 'ORDER_FAILED', 'SHIPMENT_SHIPPED', 'SHIPMENT_DELIVERED')
    );
