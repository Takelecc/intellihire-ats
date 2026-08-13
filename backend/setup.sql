-- Run once in psql or pgAdmin after installing PostgreSQL locally.
-- Example: psql -U postgres -f setup.sql

CREATE USER ats_user WITH PASSWORD 'ats_password';
CREATE DATABASE ats_db OWNER ats_user;
GRANT ALL PRIVILEGES ON DATABASE ats_db TO ats_user;
