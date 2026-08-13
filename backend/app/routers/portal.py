from datetime import date

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.dependencies import require_candidate
from app.models import Application, ApplicationStage, Candidate, Job, JobStatus, User, UserRole
from app.schemas import (
    CandidateProfileResponse,
    CandidateProfileUpdate,
    CandidateRegister,
    PortalApplicationCreate,
    PortalApplicationResponse,
    PortalJobResponse,
    TokenResponse,
    UserLogin,
)
from app.services.auth import create_access_token, hash_password, verify_password
from app.services.matching import compute_match_score
from app.services.resume_parser import parse_resume_file

router = APIRouter(prefix="/portal", tags=["portal"])


def _open_jobs_query(db: Session):
    today = date.today()
    return (
        db.query(Job)
        .filter(Job.status == JobStatus.open)
        .filter(or_(Job.active_date.is_(None), Job.active_date <= today))
        .filter(or_(Job.expired_date.is_(None), Job.expired_date >= today))
    )


def _serialize_portal_application(app: Application) -> PortalApplicationResponse:
    return PortalApplicationResponse(
        id=app.id,
        job_id=app.job_id,
        stage=app.stage,
        match_score=app.match_score,
        applied_at=app.applied_at,
        updated_at=app.updated_at,
        interview_at=app.interview_at,
        interview_location=app.interview_location or "",
        interview_duration_minutes=app.interview_duration_minutes or 60,
        job_title=app.job.title if app.job else None,
        job_department=app.job.department if app.job else None,
        job_location=app.job.location if app.job else None,
    )


def _get_or_update_candidate(
    db: Session,
    *,
    email: str,
    full_name: str,
    phone: str | None,
    resume_bytes: bytes | None = None,
    resume_filename: str | None = None,
) -> Candidate:
    candidate = db.query(Candidate).filter(Candidate.email == email).first()
    if candidate:
        candidate.full_name = full_name
        if phone:
            candidate.phone = phone
    else:
        candidate = Candidate(full_name=full_name, email=email, phone=phone)
        db.add(candidate)
        db.flush()

    if resume_bytes:
        parsed = parse_resume_file(resume_filename or "resume.txt", resume_bytes)
        candidate.resume_text = parsed["resume_text"]
        candidate.skills = parsed["skills"]
        candidate.experience_years = parsed["experience_years"]

    return candidate


def _create_job_application(
    db: Session,
    *,
    job: Job,
    candidate: Candidate,
    notes: str = "",
) -> Application:
    existing = (
        db.query(Application)
        .filter(Application.job_id == job.id, Application.candidate_id == candidate.id)
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="An application for this job already exists with this email")

    match = compute_match_score(
        candidate.skills,
        candidate.resume_text,
        job.required_skills,
        job.requirements,
        candidate.experience_years,
        job.description,
    )

    application = Application(
        job_id=job.id,
        candidate_id=candidate.id,
        notes=notes,
        match_score=match["match_score"],
        stage=ApplicationStage.applied,
    )
    db.add(application)
    db.commit()
    db.refresh(application)
    application.job = job
    return application


@router.post("/register", response_model=TokenResponse, status_code=201)
def register_candidate(payload: CandidateRegister, db: Session = Depends(get_db)):
    existing_user = db.query(User).filter(User.email == payload.email).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")

    candidate = db.query(Candidate).filter(Candidate.email == payload.email).first()
    if candidate:
        candidate.full_name = payload.full_name
        if payload.phone:
            candidate.phone = payload.phone
    else:
        candidate = Candidate(
            full_name=payload.full_name,
            email=payload.email,
            phone=payload.phone,
        )
        db.add(candidate)
        db.flush()

    user = User(
        email=payload.email,
        full_name=payload.full_name,
        hashed_password=hash_password(payload.password),
        role=UserRole.candidate,
        candidate_id=candidate.id,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user.email)
    return TokenResponse(access_token=token, user=user)


@router.post("/login", response_model=TokenResponse)
def login_candidate(payload: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if user.role != UserRole.candidate:
        raise HTTPException(status_code=403, detail="This login is for candidate accounts only")

    token = create_access_token(user.email)
    return TokenResponse(access_token=token, user=user)


@router.get("/jobs", response_model=list[PortalJobResponse])
def list_open_jobs(db: Session = Depends(get_db)):
    return _open_jobs_query(db).order_by(Job.created_at.desc()).all()


async def _public_apply_impl(
    db: Session,
    job_id: int,
    full_name: str,
    email: str,
    phone: str | None,
    notes: str,
    resume: UploadFile,
) -> PortalApplicationResponse:
    job = _open_jobs_query(db).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found or not accepting applications")

    file_bytes = await resume.read()
    if not file_bytes:
        raise HTTPException(status_code=400, detail="Resume file is required")

    candidate = _get_or_update_candidate(
        db,
        email=email.strip(),
        full_name=full_name.strip(),
        phone=phone,
        resume_bytes=file_bytes,
        resume_filename=resume.filename,
    )
    db.commit()
    db.refresh(candidate)

    return _serialize_portal_application(
        _create_job_application(db, job=job, candidate=candidate, notes=notes.strip())
    )


@router.post("/apply", response_model=PortalApplicationResponse, status_code=201)
async def public_apply_form(
    job_id: int = Form(...),
    full_name: str = Form(...),
    email: str = Form(...),
    phone: str | None = Form(None),
    notes: str = Form(""),
    resume: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    """Public apply — no login required."""
    return await _public_apply_impl(db, job_id, full_name, email, phone, notes, resume)


@router.post("/jobs/{job_id}/apply", response_model=PortalApplicationResponse, status_code=201)
async def public_apply_to_job(
    job_id: int,
    full_name: str = Form(...),
    email: str = Form(...),
    phone: str | None = Form(None),
    notes: str = Form(""),
    resume: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    """Public apply — no login required."""
    return await _public_apply_impl(db, job_id, full_name, email, phone, notes, resume)


@router.get("/jobs/{job_id}", response_model=PortalJobResponse)
def get_open_job(job_id: int, db: Session = Depends(get_db)):
    job = _open_jobs_query(db).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found or not accepting applications")
    return job


@router.get("/me", response_model=CandidateProfileResponse)
def get_my_profile(user: User = Depends(require_candidate), db: Session = Depends(get_db)):
    candidate = db.query(Candidate).filter(Candidate.id == user.candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate profile not found")
    return candidate


@router.patch("/me", response_model=CandidateProfileResponse)
def update_my_profile(
    payload: CandidateProfileUpdate,
    user: User = Depends(require_candidate),
    db: Session = Depends(get_db),
):
    candidate = db.query(Candidate).filter(Candidate.id == user.candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate profile not found")

    if payload.full_name is not None:
        candidate.full_name = payload.full_name
        user.full_name = payload.full_name
    if payload.phone is not None:
        candidate.phone = payload.phone

    db.commit()
    db.refresh(candidate)
    return candidate


@router.post("/me/resume", response_model=CandidateProfileResponse)
async def upload_my_resume(
    resume: UploadFile = File(...),
    user: User = Depends(require_candidate),
    db: Session = Depends(get_db),
):
    candidate = db.query(Candidate).filter(Candidate.id == user.candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate profile not found")

    file_bytes = await resume.read()
    parsed = parse_resume_file(resume.filename or "resume.txt", file_bytes)
    candidate.resume_text = parsed["resume_text"]
    candidate.skills = parsed["skills"]
    candidate.experience_years = parsed["experience_years"]

    db.commit()
    db.refresh(candidate)
    return candidate


@router.get("/applications", response_model=list[PortalApplicationResponse])
def list_my_applications(user: User = Depends(require_candidate), db: Session = Depends(get_db)):
    apps = (
        db.query(Application)
        .options(joinedload(Application.job))
        .filter(Application.candidate_id == user.candidate_id)
        .order_by(Application.applied_at.desc())
        .all()
    )
    return [_serialize_portal_application(app) for app in apps]


@router.get("/applications/{application_id}", response_model=PortalApplicationResponse)
def get_my_application(
    application_id: int,
    user: User = Depends(require_candidate),
    db: Session = Depends(get_db),
):
    app = (
        db.query(Application)
        .options(joinedload(Application.job))
        .filter(Application.id == application_id, Application.candidate_id == user.candidate_id)
        .first()
    )
    if not app:
        raise HTTPException(status_code=404, detail="Application not found")
    return _serialize_portal_application(app)


@router.post("/applications", response_model=PortalApplicationResponse, status_code=201)
def apply_to_job(
    payload: PortalApplicationCreate,
    user: User = Depends(require_candidate),
    db: Session = Depends(get_db),
):
    job = _open_jobs_query(db).filter(Job.id == payload.job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found or not accepting applications")

    candidate = db.query(Candidate).filter(Candidate.id == user.candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate profile not found")

    return _serialize_portal_application(
        _create_job_application(db, job=job, candidate=candidate, notes=payload.notes)
    )
