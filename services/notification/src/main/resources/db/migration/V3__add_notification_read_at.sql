-- Null means unread. A timestamp rather than a boolean because "when did you read it"
-- answers questions a flag cannot, and costs the same to store.
ALTER TABLE notifications
    ADD COLUMN read_at TIMESTAMP(6) WITH TIME ZONE;
