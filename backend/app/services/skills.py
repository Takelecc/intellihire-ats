import re

COMMON_SKILLS = [
    "python",
    "javascript",
    "typescript",
    "java",
    "c++",
    "c#",
    "go",
    "rust",
    "ruby",
    "php",
    "react",
    "vue",
    "angular",
    "next.js",
    "node.js",
    "express",
    "django",
    "flask",
    "fastapi",
    "spring",
    "postgresql",
    "mysql",
    "mongodb",
    "redis",
    "docker",
    "kubernetes",
    "aws",
    "azure",
    "gcp",
    "git",
    "ci/cd",
    "terraform",
    "linux",
    "rest",
    "graphql",
    "sql",
    "nosql",
    "machine learning",
    "deep learning",
    "nlp",
    "data analysis",
    "pandas",
    "numpy",
    "tensorflow",
    "pytorch",
    "scikit-learn",
    "html",
    "css",
    "tailwind",
    "figma",
    "agile",
    "scrum",
    "project management",
    "communication",
    "leadership",
    "problem solving",
    "web development",
    "frontend",
    "backend",
    "full stack",
    "api",
    "vite",
    "webpack",
    "sass",
    "bootstrap",
    "jquery",
    "redux",
    "prisma",
    "supabase",
    "firebase",
    "jest",
    "cypress",
    "playwright",
    "selenium",
    "microservices",
    "oauth",
    "jwt",
    "security",
    "devops",
]

# Maps alternate spellings and abbreviations to canonical skill names.
SKILL_ALIASES: dict[str, list[str]] = {
    "javascript": ["js", "javascript", "ecmascript", "es6", "es2015"],
    "typescript": ["ts", "typescript"],
    "python": ["python", "python3", "py"],
    "react": ["react", "react.js", "reactjs", "react native"],
    "node.js": ["node", "nodejs", "node.js"],
    "next.js": ["next", "nextjs", "next.js"],
    "vue": ["vue", "vue.js", "vuejs"],
    "angular": ["angular", "angularjs"],
    "postgresql": ["postgresql", "postgres", "psql", "pg"],
    "mongodb": ["mongodb", "mongo"],
    "mysql": ["mysql", "mariadb"],
    "c#": ["c#", "csharp", "c sharp", ".net", "dotnet", "asp.net"],
    "c++": ["c++", "cpp"],
    "go": ["go", "golang"],
    "machine learning": ["machine learning", "ml"],
    "deep learning": ["deep learning", "dl"],
    "nlp": ["nlp", "natural language processing"],
    "ci/cd": ["ci/cd", "cicd", "ci cd", "continuous integration", "continuous delivery"],
    "amazon web services": ["aws", "amazon web services"],
    "google cloud platform": ["gcp", "google cloud", "google cloud platform"],
    "microsoft azure": ["azure", "microsoft azure"],
    "html": ["html", "html5"],
    "css": ["css", "css3"],
    "tailwind": ["tailwind", "tailwindcss", "tailwind css"],
    "fastapi": ["fastapi", "fast api"],
    "graphql": ["graphql", "graph ql"],
    "rest": ["rest", "restful", "rest api", "restful api"],
    "api": ["api", "apis", "web api"],
    "full stack": ["full stack", "fullstack", "full-stack"],
    "frontend": ["frontend", "front-end", "front end", "ui development"],
    "backend": ["backend", "back-end", "back end", "server-side"],
    "web development": ["web development", "web dev", "web developer"],
    "devops": ["devops", "dev ops"],
    "docker": ["docker", "docker compose", "docker-compose"],
    "kubernetes": ["kubernetes", "k8s"],
    "scikit-learn": ["scikit-learn", "sklearn", "scikit learn"],
    "tensorflow": ["tensorflow", "tf"],
    "pytorch": ["pytorch", "torch"],
    "problem solving": ["problem solving", "problem-solving"],
    "project management": ["project management", "pm"],
}

# Build reverse lookup: alias (lowercase) -> canonical skill
_ALIAS_TO_CANONICAL: dict[str, str] = {}
for canonical, aliases in SKILL_ALIASES.items():
    for alias in aliases:
        _ALIAS_TO_CANONICAL[alias.lower()] = canonical
for skill in COMMON_SKILLS:
    _ALIAS_TO_CANONICAL.setdefault(skill.lower(), skill)


def _skill_in_text(skill: str, text: str) -> bool:
    """Check if a skill appears in text without false substring matches (e.g. java vs javascript)."""
    escaped = re.escape(skill.lower())
    if " " in skill or "+" in skill or "#" in skill:
        return skill.lower() in text.lower()
    return re.search(rf"(?<![a-z0-9#+]){escaped}(?![a-z0-9#+])", text.lower()) is not None


def canonicalize_skill(raw: str) -> str | None:
    """Map a raw skill string to its canonical form, or None if unrecognized."""
    cleaned = raw.strip().lower()
    if not cleaned:
        return None

    if cleaned in _ALIAS_TO_CANONICAL:
        return _ALIAS_TO_CANONICAL[cleaned]

    # Longest aliases first to avoid partial false positives (javascript before java)
    for alias, canonical in sorted(_ALIAS_TO_CANONICAL.items(), key=lambda x: -len(x[0])):
        if _skill_in_text(alias, cleaned):
            return canonical

    if cleaned in COMMON_SKILLS:
        return cleaned

    return None


def parse_skill_list(raw: str) -> set[str]:
    """Parse comma/newline-separated skill text into canonical skill set."""
    if not raw:
        return set()
    parts = [part.strip() for part in raw.replace("\n", ",").split(",")]
    skills: set[str] = set()
    for part in parts:
        if not part:
            continue
        canonical = canonicalize_skill(part)
        if canonical:
            skills.add(canonical)
        else:
            # Keep unknown skills normalized for display/matching
            skills.add(part.lower())
    return skills


def extract_skills_from_text(text: str) -> set[str]:
    """Extract known skills from free-form text (resume, job description)."""
    if not text:
        return set()

    lowered = text.lower()
    found: set[str] = set()

    for alias, canonical in sorted(_ALIAS_TO_CANONICAL.items(), key=lambda x: -len(x[0])):
        if _skill_in_text(alias, lowered):
            found.add(canonical)

    for skill in sorted(COMMON_SKILLS, key=len, reverse=True):
        if skill in found:
            continue
        if _skill_in_text(skill, lowered):
            found.add(skill)

    return found
