import io
import re

from pypdf import PdfReader

from app.services.skills import extract_skills_from_text


def extract_text_from_pdf(file_bytes: bytes) -> str:
    reader = PdfReader(io.BytesIO(file_bytes))
    pages = [page.extract_text() or "" for page in reader.pages]
    return "\n".join(pages).strip()


def estimate_experience_years(text: str) -> float:
    patterns = [
        r"(\d+(?:\.\d+)?)\+?\s*years?\s*(?:of\s*)?(?:experience|exp)",
        r"(?:experience|exp)\s*(?:of\s*)?(\d+(?:\.\d+)?)\+?\s*years?",
        r"(\d+(?:\.\d+)?)\+?\s*yrs",
    ]
    years = []
    for pattern in patterns:
        for match in re.finditer(pattern, text.lower()):
            years.append(float(match.group(1)))
    return max(years) if years else 0.0


def parse_resume_text(text: str) -> dict:
    skills = extract_skills_from_text(text)
    experience = estimate_experience_years(text)
    return {
        "resume_text": text,
        "skills": ", ".join(sorted(skills)),
        "experience_years": experience,
    }


def parse_resume_file(filename: str, file_bytes: bytes) -> dict:
    if filename.lower().endswith(".pdf"):
        text = extract_text_from_pdf(file_bytes)
    else:
        text = file_bytes.decode("utf-8", errors="ignore")
    return parse_resume_text(text)
