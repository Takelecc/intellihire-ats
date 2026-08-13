# IntelliHire — Intelligent Applicant Tracking System

A full-stack ATS built with **React**, **Python (FastAPI)**, and **SQLite** (PostgreSQL optional).

## Features

- **JWT authentication** — Register, login, and protected API routes
- **Job management** — Create and manage open positions with required skills
- **Candidate profiles** — Upload PDF/text resumes with automatic parsing
- **AI skill matching** — Score candidates against job requirements
- **Hiring pipeline** — Track applications through stages (Applied → Hired/Rejected)
- **Dashboard** — Overview of jobs, candidates, and top matches
- **Reports** — Hire rate, funnel, job performance, upcoming interviews
- **Interview calendar** — Schedule interviews and download .ics for Google Calendar / Outlook
- **Search & filters** — Filter jobs, candidates, and pipeline applications

## Project Structure

```
ats/
├── backend/          # Python FastAPI API
└── frontend/         # React + TypeScript UI
```

## Prerequisites

- Python 3.11+
- Node.js 18+

No Docker or PostgreSQL required — the backend uses SQLite by default.

## Quick Start

**Important:** The frontend needs the backend running on port 8000. Start the backend first, or use the helper script below.

### Option A — One command (Windows)

From the `ats` folder:

```powershell
.\start-dev.ps1
```

This opens the backend in a new terminal window and starts the frontend.

### Option B — Two terminals

**Terminal 1 — Backend:**

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate

pip install -r requirements.txt
copy .env.example .env

uvicorn app.main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

The SQLite database (`ats.db`) and tables are created automatically on first run.

**Terminal 2 — Frontend:**

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5174

**First visit:** create an account at `/register`, then sign in. All API routes require a valid JWT except `/api/auth/register`, `/api/auth/login`, and `/api/health`.

## Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Create account (returns JWT) |
| POST | `/api/auth/login` | Sign in (returns JWT) |
| GET | `/api/auth/me` | Current user (requires Bearer token) |

Set a strong secret in production:

```
JWT_SECRET_KEY=your-long-random-secret
```

## Email Notifications

Candidates receive an email when their application stage changes (Pipeline drag-and-drop, stage dropdown, or Application Detail page).

Add to `backend/.env`:

```env
EMAIL_ENABLED=true
MAIL_FROM=IntelliHire <noreply@yourdomain.com>
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_USE_TLS=true
```

For **Gmail**, use an [App Password](https://support.google.com/accounts/answer/185833) (not your regular password).

When `EMAIL_ENABLED=false` (default), stage changes work normally but emails are skipped (logged in the backend console).

## Optional: PostgreSQL

If you prefer PostgreSQL over SQLite, install it locally and run:

```bash
psql -U postgres -f backend/setup.sql
```

Then set in `backend/.env`:

```
DATABASE_URL=postgresql://ats_user:ats_password@localhost:5432/ats_db
```

Install the PostgreSQL driver:

```bash
pip install psycopg2-binary
```

## Intelligent Features

### Resume Parsing
Upload a PDF or text resume. The system extracts:
- Skills (Python, React, PostgreSQL, etc.)
- Years of experience

### AI Match Scoring
When a candidate applies to a job, the system computes a match score based on:
- Skill overlap between resume and job requirements
- Experience level bonus
- Missing skills report

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/jobs` | List all jobs |
| POST | `/api/jobs` | Create a job |
| POST | `/api/candidates/upload` | Upload resume |
| POST | `/api/applications` | Create application with match score |
| PATCH | `/api/applications/{id}/stage` | Move through pipeline |
| GET | `/api/analytics/dashboard` | Dashboard stats |

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React, TypeScript, Tailwind CSS, Vite |
| Backend | Python, FastAPI, SQLAlchemy |
| Database | SQLite (default) or PostgreSQL |
| Intelligence | Resume parsing + skill-based matching |

## Next Steps

- Integrate OpenAI for smarter resume analysis
