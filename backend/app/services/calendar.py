from datetime import datetime, timedelta, timezone


def _format_ics_datetime(dt: datetime) -> str:
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc).strftime("%Y%m%dT%H%M%SZ")


def build_interview_ics(
    *,
    uid: str,
    summary: str,
    description: str,
    start: datetime,
    duration_minutes: int,
    location: str,
    organizer_email: str = "noreply@intellihire.local",
) -> str:
    end = start + timedelta(minutes=duration_minutes)
    now = datetime.now(timezone.utc)
    lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//IntelliHire//Interview Scheduler//EN",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
        "BEGIN:VEVENT",
        f"UID:{uid}",
        f"DTSTAMP:{_format_ics_datetime(now)}",
        f"DTSTART:{_format_ics_datetime(start)}",
        f"DTEND:{_format_ics_datetime(end)}",
        f"SUMMARY:{summary}",
        f"DESCRIPTION:{description.replace(chr(10), '\\n')}",
        f"LOCATION:{location}",
        f"ORGANIZER:mailto:{organizer_email}",
        "END:VEVENT",
        "END:VCALENDAR",
    ]
    return "\r\n".join(lines) + "\r\n"
