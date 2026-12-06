-- Preserve deletion audit events when a student removes an unstarted request.
ALTER TABLE events DROP CONSTRAINT events_name_check;
ALTER TABLE events ADD CONSTRAINT events_name_check CHECK(name IN (
    'login','dashboard_view','request_detail_view','request_created',
    'status_changed','category_priority_changed','open_requests_exported',
    'request_deleted'
));
