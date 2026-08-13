from app.services.skills import extract_skills_from_text, parse_skill_list


def _collect_job_skills(required_skills: str, requirements: str, description: str = "") -> set[str]:
    skills = parse_skill_list(required_skills)
    skills |= extract_skills_from_text(requirements)
    skills |= extract_skills_from_text(description)
    return skills


def _collect_candidate_skills(candidate_skills: str, resume_text: str) -> set[str]:
    skills = parse_skill_list(candidate_skills)
    skills |= extract_skills_from_text(resume_text)
    return skills


def compute_match_score(
    candidate_skills: str,
    candidate_resume: str,
    job_required_skills: str,
    job_requirements: str,
    candidate_experience: float,
    job_description: str = "",
) -> dict:
    required = _collect_job_skills(job_required_skills, job_requirements, job_description)
    candidate = _collect_candidate_skills(candidate_skills, candidate_resume)

    if not required:
        score = 50.0
        matched = sorted(candidate)[:10]
        missing: list[str] = []
    else:
        matched = sorted(required & candidate)
        missing = sorted(required - candidate)
        skill_ratio = len(matched) / len(required)
        score = round(skill_ratio * 85, 1)

        exp_bonus = min(candidate_experience * 1.5, 15)
        score = min(round(score + exp_bonus, 1), 100)

    if score >= 80:
        summary = "Strong match — candidate covers most required skills."
    elif score >= 60:
        summary = "Good match — candidate has relevant skills with some gaps."
    elif score >= 40:
        summary = "Moderate match — consider screening for potential."
    else:
        summary = "Weak match — significant skill gaps detected."

    return {
        "match_score": score,
        "matched_skills": matched,
        "missing_skills": missing,
        "summary": summary,
    }
