-- Execute on the populated DEVELOPMENT database only, after recorded evidence.
ALTER TABLE requests ADD COLUMN priority VARCHAR(10) NOT NULL DEFAULT 'normal'
    CHECK(priority IN ('low','normal','high'));
CREATE TABLE residence_category_settings (
    residence_id INTEGER NOT NULL REFERENCES residences(id),
    category_id INTEGER NOT NULL REFERENCES categories(id),
    default_priority VARCHAR(10) NOT NULL CHECK(default_priority IN ('low','normal','high')),
    PRIMARY KEY(residence_id,category_id)
);
