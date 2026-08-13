import logging
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

from app.config import settings

logger = logging.getLogger(__name__)


def send_email(to_email: str, subject: str, plain_body: str, html_body: str | None = None) -> bool:
    """Send an email. Returns True on success, False if skipped or failed."""
    if not settings.email_enabled:
        logger.info("Email disabled — would send to %s: %s", to_email, subject)
        return False

    if not settings.smtp_host or not settings.mail_from:
        logger.warning("SMTP not configured — skipping email to %s", to_email)
        return False

    message = MIMEMultipart("alternative")
    message["Subject"] = subject
    message["From"] = settings.mail_from
    message["To"] = to_email
    message.attach(MIMEText(plain_body, "plain"))
    if html_body:
        message.attach(MIMEText(html_body, "html"))

    try:
        if settings.smtp_use_ssl:
            server = smtplib.SMTP_SSL(settings.smtp_host, settings.smtp_port)
        else:
            server = smtplib.SMTP(settings.smtp_host, settings.smtp_port)
            if settings.smtp_use_tls:
                server.starttls()

        if settings.smtp_user and settings.smtp_password:
            server.login(settings.smtp_user, settings.smtp_password)

        server.sendmail(settings.mail_from, [to_email], message.as_string())
        server.quit()
        logger.info("Email sent to %s: %s", to_email, subject)
        return True
    except Exception:
        logger.exception("Failed to send email to %s", to_email)
        return False
