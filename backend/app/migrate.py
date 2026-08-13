from sqlalchemy import inspect, text

from app.database import engine


def run_migrations() -> None:
    """Add new columns to existing SQLite databases without Alembic."""
    if not str(engine.url).startswith("sqlite"):
        return

    inspector = inspect(engine)
    tables = inspector.get_table_names()

    with engine.begin() as conn:
        if "applications" in tables:
            existing = {col["name"] for col in inspector.get_columns("applications")}
            if "interview_at" not in existing:
                conn.execute(text("ALTER TABLE applications ADD COLUMN interview_at DATETIME"))
            if "interview_location" not in existing:
                conn.execute(text("ALTER TABLE applications ADD COLUMN interview_location VARCHAR(255) DEFAULT ''"))
            if "interview_duration_minutes" not in existing:
                conn.execute(text("ALTER TABLE applications ADD COLUMN interview_duration_minutes INTEGER DEFAULT 60"))

        if "users" in tables:
            user_cols = {col["name"] for col in inspector.get_columns("users")}
            if "role" not in user_cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN role VARCHAR(20) DEFAULT 'recruiter'"))
                conn.execute(
                    text(
                        "UPDATE users SET role = 'admin' WHERE id = (SELECT MIN(id) FROM users)"
                    )
                )
            if "candidate_id" not in user_cols:
                conn.execute(text("ALTER TABLE users ADD COLUMN candidate_id INTEGER REFERENCES candidates(id)"))

        if "jobs" in tables:
            job_cols = {col["name"] for col in inspector.get_columns("jobs")}
            if "active_date" not in job_cols:
                conn.execute(text("ALTER TABLE jobs ADD COLUMN active_date DATE"))
            if "expired_date" not in job_cols:
                conn.execute(text("ALTER TABLE jobs ADD COLUMN expired_date DATE"))
