-- TraceAI Database Schema
-- Run this on PostgreSQL for production
-- SQLite is auto-created by SQLAlchemy in dev mode

-- Missing persons table
CREATE TABLE IF NOT EXISTS missing_persons (
    id                  VARCHAR(36) PRIMARY KEY,
    name                VARCHAR(255) NOT NULL,
    age                 INTEGER,
    gender              VARCHAR(20),
    last_seen_location  VARCHAR(500),
    last_seen_date      VARCHAR(20),
    contact_name        VARCHAR(255),
    contact_phone       VARCHAR(50),
    description         TEXT DEFAULT '',
    photo_path          VARCHAR(500),
    status              VARCHAR(20) DEFAULT 'missing',
    reported_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Scan results table
CREATE TABLE IF NOT EXISTS scan_results (
    id              VARCHAR(36) PRIMARY KEY,
    query_photo     VARCHAR(500),
    matches_found   INTEGER DEFAULT 0,
    scan_time       FLOAT DEFAULT 0.0,
    location        VARCHAR(500) DEFAULT '',
    scanned_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_persons_status ON missing_persons(status);
CREATE INDEX IF NOT EXISTS idx_persons_location ON missing_persons(last_seen_location);
CREATE INDEX IF NOT EXISTS idx_scans_date ON scan_results(scanned_at);

-- Create PostgreSQL user and database (run as superuser)
-- CREATE DATABASE traceai;
-- CREATE USER traceai_user WITH PASSWORD 'yourpassword';
-- GRANT ALL PRIVILEGES ON DATABASE traceai TO traceai_user;
