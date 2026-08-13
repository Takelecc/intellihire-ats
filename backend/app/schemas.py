from datetime import date, datetime

from pydantic import BaseModel, EmailStr, Field, model_validator

from app.models import ApplicationStage, JobStatus, UserRole


class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    full_name: str = Field(min_length=1, max_length=200)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserResponse(BaseModel):
    id: int
    email: EmailStr
    full_name: str
    role: UserRole
    created_at: datetime

    class Config:
        from_attributes = True


class UserRoleUpdate(BaseModel):
    role: UserRole


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class JobBase(BaseModel):
    title: str
    department: str
    location: str = "Remote"
    description: str
    requirements: str
    required_skills: str = ""
    status: JobStatus = JobStatus.open
    active_date: date | None = None
    expired_date: date | None = None

    @model_validator(mode="after")
    def validate_date_range(self):
        if self.active_date and self.expired_date and self.expired_date < self.active_date:
            raise ValueError("Expired date must be on or after active date")
        return self


class JobCreate(JobBase):
    pass


class JobUpdate(BaseModel):
    title: str | None = None
    department: str | None = None
    location: str | None = None
    description: str | None = None
    requirements: str | None = None
    required_skills: str | None = None
    status: JobStatus | None = None
    active_date: date | None = None
    expired_date: date | None = None

    @model_validator(mode="after")
    def validate_date_range(self):
        if self.active_date and self.expired_date and self.expired_date < self.active_date:
            raise ValueError("Expired date must be on or after active date")
        return self


class JobResponse(JobBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


class CandidateBase(BaseModel):
    full_name: str
    email: EmailStr
    phone: str | None = None
    resume_text: str = ""
    skills: str = ""
    experience_years: float = 0


class CandidateCreate(CandidateBase):
    pass


class CandidateResponse(CandidateBase):
    id: int
    created_at: datetime

    class Config:
        from_attributes = True


class CandidateDetailResponse(CandidateResponse):
    applications: list["ApplicationResponse"] = Field(default_factory=list)


class ApplicationCreate(BaseModel):
    job_id: int
    candidate_id: int
    notes: str = ""


class ApplicationStageUpdate(BaseModel):
    stage: ApplicationStage
    notes: str | None = None


class ApplicationNotesUpdate(BaseModel):
    notes: str


class InterviewScheduleUpdate(BaseModel):
    interview_at: datetime | None = None
    interview_location: str = ""
    interview_duration_minutes: int = Field(default=60, ge=15, le=480)


class ApplicationResponse(BaseModel):
    id: int
    job_id: int
    candidate_id: int
    stage: ApplicationStage
    match_score: float
    notes: str
    applied_at: datetime
    updated_at: datetime
    interview_at: datetime | None = None
    interview_location: str = ""
    interview_duration_minutes: int = 60
    job_title: str | None = None
    candidate_name: str | None = None
    candidate_email: str | None = None

    class Config:
        from_attributes = True


class ApplicationDetailResponse(ApplicationResponse):
    job_department: str | None = None
    job_location: str | None = None
    job_required_skills: str | None = None
    candidate_phone: str | None = None
    candidate_skills: str | None = None
    candidate_experience_years: float | None = None
    matched_skills: list[str] = Field(default_factory=list)
    missing_skills: list[str] = Field(default_factory=list)
    match_summary: str = ""


class MatchResult(BaseModel):
    candidate_id: int
    job_id: int
    match_score: float
    matched_skills: list[str]
    missing_skills: list[str]
    summary: str


class DashboardStats(BaseModel):
    total_jobs: int
    open_jobs: int
    total_candidates: int
    total_applications: int
    applications_by_stage: dict[str, int]
    top_matches: list[ApplicationResponse]


class JobReportRow(BaseModel):
    job_id: int
    job_title: str
    department: str
    applications: int
    hired: int
    rejected: int
    avg_match_score: float
    conversion_rate: float


class AdvancedReport(BaseModel):
    total_applications: int
    total_hired: int
    total_rejected: int
    hire_rate: float
    rejection_rate: float
    avg_match_score: float
    avg_days_in_pipeline: float
    stage_funnel: dict[str, int]
    applications_by_job: list[JobReportRow]
    applications_by_department: dict[str, int]
    upcoming_interviews: list[ApplicationResponse]
    recent_applications_30d: int


class CandidateRegister(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    full_name: str = Field(min_length=1, max_length=200)
    phone: str | None = None


class CandidateProfileUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=1, max_length=200)
    phone: str | None = None


class CandidateProfileResponse(BaseModel):
    id: int
    full_name: str
    email: str
    phone: str | None
    skills: str
    experience_years: float

    class Config:
        from_attributes = True


class PortalJobResponse(BaseModel):
    id: int
    title: str
    department: str
    location: str
    description: str
    requirements: str
    required_skills: str
    active_date: date | None
    expired_date: date | None
    created_at: datetime

    class Config:
        from_attributes = True


class PortalApplicationCreate(BaseModel):
    job_id: int
    notes: str = ""


class PortalApplicationResponse(BaseModel):
    id: int
    job_id: int
    stage: ApplicationStage
    match_score: float
    applied_at: datetime
    updated_at: datetime
    interview_at: datetime | None
    interview_location: str
    interview_duration_minutes: int
    job_title: str | None = None
    job_department: str | None = None
    job_location: str | None = None

    class Config:
        from_attributes = True


CandidateDetailResponse.model_rebuild()
