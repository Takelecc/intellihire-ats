from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.dependencies import get_current_user, require_recruiter, require_staff
from app.models import Application, Candidate
from app.schemas import CandidateCreate, CandidateDetailResponse, CandidateResponse
from app.routers.applications import _serialize_application
from app.services.matching import compute_match_score
from app.services.resume_parser import parse_resume_file, parse_resume_text

router = APIRouter(prefix="/candidates", tags=["candidates"], dependencies=[Depends(require_staff)])


@router.get("", response_model=list[CandidateResponse])
def list_candidates(
    q: str | None = None,
    skill: str | None = None,
    min_experience: float | None = Query(None, ge=0),
    db: Session = Depends(get_db),
):
    query = db.query(Candidate)
    if q:
        like = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Candidate.full_name.ilike(like),
                Candidate.email.ilike(like),
                Candidate.skills.ilike(like),
                Candidate.resume_text.ilike(like),
            )
        )
    if skill:
        query = query.filter(Candidate.skills.ilike(f"%{skill.strip()}%"))
    if min_experience is not None:
        query = query.filter(Candidate.experience_years >= min_experience)
    return query.order_by(Candidate.created_at.desc()).all()


@router.post("", response_model=CandidateResponse, status_code=201, dependencies=[Depends(require_recruiter)])
def create_candidate(payload: CandidateCreate, db: Session = Depends(get_db)):
    existing = db.query(Candidate).filter(Candidate.email == payload.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Candidate with this email already exists")

    parsed = parse_resume_text(payload.resume_text) if payload.resume_text else {}
    candidate = Candidate(
        **payload.model_dump(),
        skills=payload.skills or parsed.get("skills", ""),
        experience_years=payload.experience_years or parsed.get("experience_years", 0),
    )
    db.add(candidate)
    db.commit()
    db.refresh(candidate)
    return candidate


@router.post("/upload", response_model=CandidateResponse, status_code=201, dependencies=[Depends(require_recruiter)])
async def upload_candidate(
    full_name: str = Form(...),
    email: str = Form(...),
    phone: str | None = Form(None),
    resume: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    existing = db.query(Candidate).filter(Candidate.email == email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Candidate with this email already exists")

    file_bytes = await resume.read()
    parsed = parse_resume_file(resume.filename or "resume.txt", file_bytes)

    candidate = Candidate(
        full_name=full_name,
        email=email,
        phone=phone,
        resume_text=parsed["resume_text"],
        skills=parsed["skills"],
        experience_years=parsed["experience_years"],
    )
    db.add(candidate)
    db.commit()
    db.refresh(candidate)
    return candidate


@router.get("/{candidate_id}", response_model=CandidateDetailResponse)
def get_candidate(candidate_id: int, db: Session = Depends(get_db)):
    candidate = (
        db.query(Candidate)
        .options(joinedload(Candidate.applications).joinedload(Application.job))
        .filter(Candidate.id == candidate_id)
        .first()
    )
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    applications = sorted(candidate.applications, key=lambda a: a.applied_at, reverse=True)
    return CandidateDetailResponse(
        id=candidate.id,
        full_name=candidate.full_name,
        email=candidate.email,
        phone=candidate.phone,
        resume_text=candidate.resume_text,
        skills=candidate.skills,
        experience_years=candidate.experience_years,
        created_at=candidate.created_at,
        applications=[_serialize_application(app) for app in applications],
    )


@router.delete("/{candidate_id}", status_code=204, dependencies=[Depends(require_recruiter)])
def delete_candidate(candidate_id: int, db: Session = Depends(get_db)):
    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")
    db.delete(candidate)
    db.commit()


@router.get("/{candidate_id}/match/{job_id}")
def match_candidate_to_job(candidate_id: int, job_id: int, db: Session = Depends(get_db)):
    from app.models import Job

    candidate = db.query(Candidate).filter(Candidate.id == candidate_id).first()
    job = db.query(Job).filter(Job.id == job_id).first()
    if not candidate or not job:
        raise HTTPException(status_code=404, detail="Candidate or job not found")

    result = compute_match_score(
        candidate.skills,
        candidate.resume_text,
        job.required_skills,
        job.requirements,
        candidate.experience_years,
        job.description,
    )
    return {
        "candidate_id": candidate_id,
        "job_id": job_id,
        **result,
    }
