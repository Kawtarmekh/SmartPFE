"""
Service d'envoi d'e-mails (SMTP configurable) avec mode journalisé de secours en développement.
Utilisé pour la réinitialisation de mot de passe, la confirmation et les notifications importantes.
"""
import logging
import smtplib
from email.message import EmailMessage
from app.config import settings

logger = logging.getLogger("smartpfe.email")

# Historique en mémoire pour vérification en environnement de développement/test sans serveur SMTP
SENT_EMAILS_LOG = []


def send_email(to_email: str, subject: str, html_body: str, text_body: str = "") -> bool:
    """
    Envoie un e-mail via SMTP si SMTP_HOST est configuré ; sinon journalise proprement
    le message en console et en mémoire pour faciliter les démonstrations locales.
    """
    SENT_EMAILS_LOG.append({
        "to": to_email,
        "subject": subject,
        "text": text_body or html_body,
    })

    if not settings.SMTP_HOST:
        logger.info("[DEV EMAIL] À: %s | Objet: %s | Contenu: %s", to_email, subject, text_body)
        return True

    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = settings.SMTP_FROM_EMAIL
    msg["To"] = to_email
    msg.set_content(text_body or "Consultez la version HTML de ce message.")
    msg.add_alternative(html_body, subtype="html")

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as server:
            server.starttls()
            if settings.SMTP_USER and settings.SMTP_PASSWORD:
                server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.send_message(msg)
        return True
    except Exception as exc:
        logger.warning("Échec d'envoi SMTP vers %s : %s", to_email, exc)
        return False


def send_password_reset_email(to_email: str, full_name: str, reset_link: str) -> bool:
    subject = "SmartPFE - Réinitialisation de votre mot de passe"
    text_body = (
        f"Bonjour {full_name},\n\n"
        f"Une demande de réinitialisation de mot de passe a été effectuée pour votre compte SmartPFE.\n"
        f"Ce lien est à usage unique et valable pendant 45 minutes :\n{reset_link}\n\n"
        f"Si vous n'êtes pas à l'origine de cette demande, ignorez simplement cet e-mail."
    )
    html_body = (
        f"<p>Bonjour <b>{full_name}</b>,</p>"
        f"<p>Une demande de réinitialisation de mot de passe a été effectuée pour votre compte SmartPFE.</p>"
        f"<p>Ce lien à usage unique est valable pendant <b>45 minutes</b> :</p>"
        f"<p><a href='{reset_link}' style='padding:10px 18px;background:#1d4ed8;color:#fff;text-decoration:none;border-radius:8px;'>Réinitialiser mon mot de passe</a></p>"
        f"<p style='font-size:12px;color:#64748b'>Lien direct : {reset_link}</p>"
    )
    return send_email(to_email, subject, html_body, text_body)


def send_password_changed_confirmation(to_email: str, full_name: str) -> bool:
    subject = "SmartPFE - Confirmation de changement de mot de passe"
    text_body = (
        f"Bonjour {full_name},\n\n"
        f"Votre mot de passe SmartPFE vient d'être modifié avec succès. "
        f"Toutes vos sessions actives précédentes ont été déconnectées par sécurité."
    )
    html_body = (
        f"<p>Bonjour <b>{full_name}</b>,</p>"
        f"<p>Votre mot de passe SmartPFE a été modifié avec succès. Toutes vos sessions précédentes ont été invalidées.</p>"
    )
    return send_email(to_email, subject, html_body, text_body)
