from datetime import datetime, timedelta

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query
from fastapi.responses import Response
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.dependencies import get_current_user, require_recruiter, require_staff
from app.models import Application, ApplicationStage, Candidate, Job
from app.schemas import (
    ApplicationCreate,
    ApplicationDetailResponse,
    ApplicationNotesUpdate,
    ApplicationResponse,
    ApplicationStageUpdate,
    InterviewScheduleUpdate,
)
from app.services.calendar import build_interview_ics
from app.services.matching import compute_match_score
from app.services.notifications import notify_stage_change

router = APIRouter(prefix="/applications", tags=["applications"], dependencies=[Depends(require_staff)])


def _serialize_application(app: Application) -> ApplicationResponse:
    return ApplicationResponse(
        id=app.id,
        job_id=app.job_id,
        candidate_id=app.candidate_id,
        stage=app.stage,
        match_score=app.match_score,
        notes=app.notes,
        applied_at=app.applied_at,
        updated_at=app.updated_at,
        interview_at=app.interview_at,
        interview_location=app.interview_location or "",
        interview_duration_minutes=app.interview_duration_minutes or 60,
        job_title=app.job.title if app.job else None,
        candidate_name=app.candidate.full_name if app.candidate else None,
        candidate_email=app.candidate.email if app.candidate else None,
    )


@router.get("", response_model=list[ApplicationResponse])
def list_applications(
    job_id: int | None = None,
    stage: ApplicationStage | None = None,
    q: str | None = None,
    min_score: float | None = Query(None, ge=0, le=100),
    max_score: float | None = Query(None, ge=0, le=100),
    has_interview: bool | None = None,
    db: Session = Depends(get_db),
):
    query = (
        db.query(Application)
        .options(joinedload(Application.job), joinedload(Application.candidate))
        .join(Application.candidate)
        .join(Application.job)
    )
    if job_id:
        query = query.filter(Application.job_id == job_id)
    if stage:
        query = query.filter(Application.stage == stage)
    if min_score is not None:
        query = query.filter(Application.match_score >= min_score)
    if max_score is not None:
        query = query.filter(Application.match_score <= max_score)
    if has_interview is True:
        query = query.filter(Application.interview_at.isnot(None))
    elif has_interview is False:
        query = query.filter(Application.interview_at.is_(None))
    if q:
        like = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Candidate.full_name.ilike(like),
                Candidate.email.ilike(like),
                Job.title.ilike(like),
            )
        )
    apps = query.order_by(Application.match_score.desc(), Application.applied_at.desc()).all()
    return [_serialize_application(app) for app in apps]


@router.get("/interviews/upcoming", response_model=list[ApplicationResponse])
def upcoming_interviews(db: Session = Depends(get_db)):
    now = datetime.utcnow()
    apps = (
        db.query(Application)
        .options(joinedload(Application.job), joinedload(Application.candidate))
        .filter(Application.interview_at.isnot(None), Application.interview_at >= now)
        .order_by(Application.interview_at.asc())
        .limit(50)
        .all()
    )
    return [_serialize_application(app) for app in apps]


@router.post("/recalculate-scores", dependencies=[Depends(require_recruiter)])
def recalculate_scores(db: Session = Depends(get_db)):
    """Recompute match scores for all applications using the latest matching logic."""
    apps = (
        db.query(Application)
        .options(joinedload(Application.job), joinedload(Application.candidate))
        .all()
    )
    updated = 0
    for app in apps:
        if not app.job or not app.candidate:
            continue
        match = compute_match_score(
            app.candidate.skills,
            app.candidate.resume_text,
            app.job.required_skills,
            app.job.requirements,
            app.candidate.experience_years,
            app.job.description,
        )
        app.match_score = match["match_score"]
        updated += 1
    db.commit()
    return {"updated": updated}


def _serialize_application_detail(app: Application) -> ApplicationDetailResponse:
    match = compute_match_score(
        app.candidate.skills if app.candidate else "",
        app.candidate.resume_text if app.candidate else "",
        app.job.required_skills if app.job else "",
        app.job.requirements if app.job else "",
        app.candidate.experience_years if app.candidate else 0,
        app.job.description if app.job else "",
    )
    base = _serialize_application(app)
    return ApplicationDetailResponse(
        **base.model_dump(),
        job_department=app.job.department if app.job else None,
        job_location=app.job.location if app.job else None,
        job_required_skills=app.job.required_skills if app.job else None,
        candidate_phone=app.candidate.phone if app.candidate else None,
        candidate_skills=app.candidate.skills if app.candidate else None,
        candidate_experience_years=app.candidate.experience_years if app.candidate else None,
        matched_skills=match["matched_skills"],
        missing_skills=match["missing_skills"],
        match_summary=match["summary"],
    )


@router.get("/{application_id}", response_model=ApplicationDetailResponse)
def get_application(application_id: int, db: Session = Depends(get_db)):
    application = (
        db.query(Application)
        .options(joinedload(Application.job), joinedload(Application.candidate))
        .filter(Application.id == application_id)
        .first()
    )
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    return _serialize_application_detail(application)


@router.post("", response_model=ApplicationResponse, status_code=201, dependencies=[Depends(require_recruiter)])
def create_application(payload: ApplicationCreate, db: Session = Depends(get_db)):
    job = db.query(Job).filter(Job.id == payload.job_id).first()
    candidate = db.query(Candidate).filter(Candidate.id == payload.candidate_id).first()
    if not job or not candidate:
        raise HTTPException(status_code=404, detail="Job or candidate not found")

    existing = (
        db.query(Application)
        .filter(Application.job_id == payload.job_id, Application.candidate_id == payload.candidate_id)
        .first()
    )
    if existing:
        raise HTTPException(status_code=400, detail="Application already exists")

    match = compute_match_score(
        candidate.skills,
        candidate.resume_text,
        job.required_skills,
        job.requirements,
        candidate.experience_years,
        job.description,
    )

    application = Application(
        job_id=payload.job_id,
        candidate_id=payload.candidate_id,
        notes=payload.notes,
        match_score=match["match_score"],
    )
    db.add(application)
    db.commit()
    db.refresh(application)

    application.job = job
    application.candidate = candidate
    return _serialize_application(application)


@router.patch("/{application_id}", response_model=ApplicationResponse, dependencies=[Depends(require_recruiter)])
def update_application_notes(
    application_id: int, payload: ApplicationNotesUpdate, db: Session = Depends(get_db)
):
    application = (
        db.query(Application)
        .options(joinedload(Application.job), joinedload(Application.candidate))
        .filter(Application.id == application_id)
        .first()
    )
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")

    application.notes = payload.notes
    application.updated_at = datetime.utcnow()

    db.commit()
    db.refresh(application)
    return _serialize_application(application)


@router.patch("/{application_id}/stage", response_model=ApplicationResponse, dependencies=[Depends(require_recruiter)])
def update_stage(
    application_id: int,
    payload: ApplicationStageUpdate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    application = (
        db.query(Application)
        .options(joinedload(Application.job), joinedload(Application.candidate))
        .filter(Application.id == application_id)
        .first()
    )
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")

    old_stage = application.stage.value
    application.stage = payload.stage
    if payload.notes is not None:
        application.notes = payload.notes
    application.updated_at = datetime.utcnow()

    db.commit()
    db.refresh(application)

    if application.candidate and application.job and old_stage != payload.stage.value:
        background_tasks.add_task(
            notify_stage_change,
            candidate_email=application.candidate.email,
            candidate_name=application.candidate.full_name,
            job_title=application.job.title,
            old_stage=old_stage,
            new_stage=payload.stage.value,
        )

    return _serialize_application(application)


@router.patch("/{application_id}/interview", response_model=ApplicationResponse, dependencies=[Depends(require_recruiter)])
def schedule_interview(
    application_id: int,
    payload: InterviewScheduleUpdate,
    db: Session = Depends(get_db),
):
    application = (
        db.query(Application)
        .options(joinedload(Application.job), joinedload(Application.candidate))
        .filter(Application.id == application_id)
        .first()
    )
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")

    application.interview_at = payload.interview_at
    application.interview_location = payload.interview_location
    application.interview_duration_minutes = payload.interview_duration_minutes
    application.updated_at = datetime.utcnow()

    if payload.interview_at and application.stage in (
        ApplicationStage.applied,
        ApplicationStage.screening,
    ):
        application.stage = ApplicationStage.interview

    db.commit()
    db.refresh(application)
    return _serialize_application(application)


@router.get("/{application_id}/calendar.ics")
def download_interview_calendar(application_id: int, db: Session = Depends(get_db)):
    application = (
        db.query(Application)
        .options(joinedload(Application.job), joinedload(Application.candidate))
        .filter(Application.id == application_id)
        .first()
    )
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    if not application.interview_at:
        raise HTTPException(status_code=400, detail="No interview scheduled")

    candidate_name = application.candidate.full_name if application.candidate else "Candidate"
    job_title = application.job.title if application.job else "Position"
    summary = f"Interview: {candidate_name} — {job_title}"
    description = f"IntelliHire interview for {job_title}\\nCandidate: {candidate_name}"
    ics = build_interview_ics(
        uid=f"intellihire-interview-{application.id}@intellihire",
        summary=summary,
        description=description,
        start=application.interview_at,
        duration_minutes=application.interview_duration_minutes or 60,
        location=application.interview_location or "TBD",
    )
    filename = f"interview-{application.id}.ics"
    return Response(
        content=ics,
        media_type="text/calendar",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.delete("/{application_id}", status_code=204, dependencies=[Depends(require_recruiter)])
def delete_application(application_id: int, db: Session = Depends(get_db)):
    application = db.query(Application).filter(Application.id == application_id).first()
    if not application:
        raise HTTPException(status_code=404, detail="Application not found")
    db.delete(application)
    db.commit()
