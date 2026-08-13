from datetime import datetime, timedelta

from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.dependencies import require_staff
from app.models import Application, ApplicationStage, Candidate, Job, JobStatus
from app.schemas import AdvancedReport, DashboardStats, JobReportRow
from app.routers.applications import _serialize_application

router = APIRouter(prefix="/analytics", tags=["analytics"], dependencies=[Depends(require_staff)])


@router.get("/dashboard", response_model=DashboardStats)
def get_dashboard(db: Session = Depends(get_db)):
    total_jobs = db.query(Job).count()
    open_jobs = db.query(Job).filter(Job.status == JobStatus.open).count()
    total_candidates = db.query(Candidate).count()
    total_applications = db.query(Application).count()

    applications_by_stage = {
        stage.value: db.query(Application).filter(Application.stage == stage).count()
        for stage in ApplicationStage
    }

    top_apps = (
        db.query(Application)
        .options(joinedload(Application.job), joinedload(Application.candidate))
        .order_by(Application.match_score.desc())
        .limit(5)
        .all()
    )

    return DashboardStats(
        total_jobs=total_jobs,
        open_jobs=open_jobs,
        total_candidates=total_candidates,
        total_applications=total_applications,
        applications_by_stage=applications_by_stage,
        top_matches=[_serialize_application(app) for app in top_apps],
    )


@router.get("/reports", response_model=AdvancedReport)
def get_advanced_report(db: Session = Depends(get_db)):
    total = db.query(Application).count()
    hired = db.query(Application).filter(Application.stage == ApplicationStage.hired).count()
    rejected = db.query(Application).filter(Application.stage == ApplicationStage.rejected).count()

    avg_match = db.query(func.avg(Application.match_score)).scalar() or 0.0

    apps = db.query(Application).all()
    if apps:
        days = [(a.updated_at - a.applied_at).total_seconds() / 86400 for a in apps]
        avg_days = sum(days) / len(days)
    else:
        avg_days = 0.0

    stage_funnel = {
        stage.value: db.query(Application).filter(Application.stage == stage).count()
        for stage in ApplicationStage
    }

    by_department: dict[str, int] = {}
    dept_rows = (
        db.query(Job.department, func.count(Application.id))
        .join(Application, Application.job_id == Job.id)
        .group_by(Job.department)
        .all()
    )
    for dept, count in dept_rows:
        by_department[dept] = count

    job_rows: list[JobReportRow] = []
    jobs = db.query(Job).all()
    for job in jobs:
        job_apps = db.query(Application).filter(Application.job_id == job.id).all()
        if not job_apps:
            continue
        job_hired = sum(1 for a in job_apps if a.stage == ApplicationStage.hired)
        job_rejected = sum(1 for a in job_apps if a.stage == ApplicationStage.rejected)
        avg_job_match = sum(a.match_score for a in job_apps) / len(job_apps)
        job_rows.append(
            JobReportRow(
                job_id=job.id,
                job_title=job.title,
                department=job.department,
                applications=len(job_apps),
                hired=job_hired,
                rejected=job_rejected,
                avg_match_score=round(avg_job_match, 1),
                conversion_rate=round((job_hired / len(job_apps)) * 100, 1),
            )
        )
    job_rows.sort(key=lambda r: r.applications, reverse=True)

    now = datetime.utcnow()
    upcoming = (
        db.query(Application)
        .options(joinedload(Application.job), joinedload(Application.candidate))
        .filter(Application.interview_at.isnot(None), Application.interview_at >= now)
        .order_by(Application.interview_at.asc())
        .limit(10)
        .all()
    )

    thirty_days_ago = now - timedelta(days=30)
    recent = db.query(Application).filter(Application.applied_at >= thirty_days_ago).count()

    return AdvancedReport(
        total_applications=total,
        total_hired=hired,
        total_rejected=rejected,
        hire_rate=round((hired / total * 100) if total else 0, 1),
        rejection_rate=round((rejected / total * 100) if total else 0, 1),
        avg_match_score=round(float(avg_match), 1),
        avg_days_in_pipeline=round(avg_days, 1),
        stage_funnel=stage_funnel,
        applications_by_job=job_rows,
        applications_by_department=by_department,
        upcoming_interviews=[_serialize_application(a) for a in upcoming],
        recent_applications_30d=recent,
    )
