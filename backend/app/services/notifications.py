from app.models import ApplicationStage
from app.services.email import send_email

STAGE_LABELS: dict[str, str] = {
    ApplicationStage.applied.value: "Applied",
    ApplicationStage.screening.value: "Screening",
    ApplicationStage.interview.value: "Interview",
    ApplicationStage.offer.value: "Offer",
    ApplicationStage.hired.value: "Hired",
    ApplicationStage.rejected.value: "Rejected",
}


def _stage_message(new_stage: str) -> str:
    messages = {
        "applied": "We have received your application and our team will review it soon.",
        "screening": "Your application is now in our screening stage. We will be in touch if we need more information.",
        "interview": "Great news! We would like to invite you to the interview stage for this role.",
        "offer": "Congratulations! Your application has moved to the offer stage.",
        "hired": "Congratulations! We are pleased to let you know that you have been hired for this position.",
        "rejected": "Thank you for your interest. After careful consideration, we will not be moving forward with your application at this time.",
    }
    return messages.get(new_stage, "Your application status has been updated.")


def notify_stage_change(
    *,
    candidate_email: str,
    candidate_name: str,
    job_title: str,
    old_stage: str,
    new_stage: str,
) -> bool:
    if old_stage == new_stage:
        return False

    old_label = STAGE_LABELS.get(old_stage, old_stage.title())
    new_label = STAGE_LABELS.get(new_stage, new_stage.title())
    message = _stage_message(new_stage)

    subject = f"Application update — {job_title} ({new_label})"
    plain = f"""Hello {candidate_name},

Your application for "{job_title}" at IntelliHire has been updated.

Previous stage: {old_label}
Current stage:  {new_label}

{message}

Thank you,
IntelliHire Recruiting Team
"""

    html = f"""<!DOCTYPE html>
<html>
<body style="font-family: sans-serif; color: #1a1a1a; line-height: 1.5;">
  <p>Hello <strong>{candidate_name}</strong>,</p>
  <p>Your application for <strong>{job_title}</strong> at IntelliHire has been updated.</p>
  <table style="margin: 16px 0; border-collapse: collapse;">
    <tr><td style="padding: 4px 12px 4px 0; color: #666;">Previous stage</td><td>{old_label}</td></tr>
    <tr><td style="padding: 4px 12px 4px 0; color: #666;">Current stage</td><td><strong>{new_label}</strong></td></tr>
  </table>
  <p>{message}</p>
  <p style="color: #666; font-size: 14px;">Thank you,<br>IntelliHire Recruiting Team</p>
</body>
</html>"""

    return send_email(candidate_email, subject, plain, html)
