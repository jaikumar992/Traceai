import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
import os

# Read .env file manually — no dotenv needed
def _read_env():
    env_path = os.path.join(os.path.dirname(__file__), ".env")
    if os.path.exists(env_path):
        for line in open(env_path):
            line = line.strip()
            if "=" in line and not line.startswith("#"):
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip())
_read_env()

# ── Config ─────────────────────────────────────────
GMAIL_USER     = os.getenv("EMAIL_SENDER", "")
GMAIL_PASSWORD = os.getenv("EMAIL_PASSWORD", "")
POLICE_EMAIL   = os.getenv("POLICE_EMAIL", GMAIL_USER)  # .env mein POLICE_EMAIL add karo


def _send(to_email: str, subject: str, html_body: str) -> bool:
    """Base email sender."""
    if not GMAIL_USER or not GMAIL_PASSWORD:
        print("⚠️  Email not configured — skipping")
        return False
    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"]    = f"TraceAI System <{GMAIL_USER}>"
        msg["To"]      = to_email
        msg.attach(MIMEText(html_body, "html"))
        with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
            server.login(GMAIL_USER, GMAIL_PASSWORD)
            server.sendmail(GMAIL_USER, to_email, msg.as_string())
        print(f"✅ Email sent to {to_email}")
        return True
    except Exception as e:
        print(f"❌ Email failed: {e}")
        return False


def send_match_email(
    to_email: str,
    family_name: str,
    missing_person_name: str,
    match_confidence: float,
    location: str,
    scanner_contact: str = "TraceAI System"
):
    """Send email to family when a match is found."""
    subject = f"🚨 URGENT: Possible Match Found for {missing_person_name}"
    html_body = f"""
    <html>
    <body style="font-family: Arial, sans-serif; background: #f4f4f4; padding: 20px;">
      <div style="max-width: 600px; margin: auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
        <div style="background: linear-gradient(135deg, #0d1828, #162236); padding: 30px; text-align: center;">
          <h1 style="color: #00d4ff; font-size: 28px; margin: 0; letter-spacing: 3px;">TraceAI</h1>
          <p style="color: #5a7a90; margin: 6px 0 0; font-size: 13px;">Missing Person AI Finder</p>
        </div>
        <div style="background: #fff3cd; border-left: 5px solid #ff6b35; padding: 16px 24px;">
          <h2 style="color: #ff6b35; margin: 0; font-size: 18px;">🚨 Possible Match Detected!</h2>
          <p style="color: #856404; margin: 6px 0 0; font-size: 14px;">Our AI system has found a potential match for your missing person report.</p>
        </div>
        <div style="padding: 30px 24px;">
          <p style="font-size: 16px; color: #333;">Dear <strong>{family_name}</strong>,</p>
          <p style="color: #555; line-height: 1.6;">
            Our AI face recognition system has found a <strong style="color: #28a745;">{match_confidence:.0f}% match</strong>
            for <strong>{missing_person_name}</strong>.
          </p>
          <div style="background: #f8f9fa; border: 1px solid #dee2e6; border-radius: 10px; padding: 20px; margin: 20px 0;">
            <h3 style="color: #333; margin: 0 0 16px; font-size: 16px;">Match Details</h3>
            <table style="width: 100%; font-size: 14px; color: #555;">
              <tr><td style="padding: 6px 0; font-weight: bold; width: 40%;">Missing Person:</td><td>{missing_person_name}</td></tr>
              <tr><td style="padding: 6px 0; font-weight: bold;">Match Confidence:</td><td style="color: #28a745; font-weight: bold;">{match_confidence:.0f}%</td></tr>
              <tr><td style="padding: 6px 0; font-weight: bold;">Location:</td><td>📍 {location}</td></tr>
              <tr><td style="padding: 6px 0; font-weight: bold;">Reported By:</td><td>{scanner_contact}</td></tr>
            </table>
          </div>
          <div style="background: #fff3cd; border-radius: 8px; padding: 14px; font-size: 13px; color: #856404;">
            ⚠️ <strong>Important:</strong> This is an AI-generated match. Please verify in person before taking action.
          </div>
        </div>
        <div style="background: #f8f9fa; padding: 20px 24px; text-align: center; border-top: 1px solid #dee2e6;">
          <p style="color: #999; font-size: 12px; margin: 0;">Automated message from TraceAI System.</p>
        </div>
      </div>
    </body>
    </html>
    """
    return _send(to_email, subject, html_body)


def send_police_alert(
    missing_person_name: str,
    match_confidence: float,
    location: str,
    age: int,
    gender: str,
    contact_name: str,
    contact_phone: str,
    case_id: str,
):
    """Send urgent alert email to police."""
    subject = f"🚔 URGENT POLICE ALERT — Missing Person Match: {missing_person_name}"
    html_body = f"""
    <html>
    <body style="font-family: Arial, sans-serif; background: #f4f4f4; padding: 20px;">
      <div style="max-width: 600px; margin: auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
        <div style="background: linear-gradient(135deg, #8B0000, #cc0000); padding: 30px; text-align: center;">
          <h1 style="color: white; font-size: 26px; margin: 0; letter-spacing: 2px;">🚔 POLICE ALERT</h1>
          <p style="color: #ffcccc; margin: 6px 0 0; font-size: 13px;">TraceAI — Missing Person AI Finder</p>
        </div>
        <div style="background: #ffe0e0; border-left: 6px solid #cc0000; padding: 16px 24px;">
          <h2 style="color: #cc0000; margin: 0; font-size: 18px;">URGENT: Possible Missing Person Located</h2>
          <p style="color: #7a0000; margin: 6px 0 0; font-size: 14px;">AI system has detected a high-confidence match. Immediate action required.</p>
        </div>
        <div style="padding: 30px 24px;">
          <div style="background: #f8f9fa; border: 2px solid #cc0000; border-radius: 10px; padding: 20px; margin-bottom: 20px;">
            <h3 style="color: #cc0000; margin: 0 0 16px;">CASE DETAILS</h3>
            <table style="width: 100%; font-size: 14px; color: #333; border-collapse: collapse;">
              <tr style="border-bottom: 1px solid #eee;"><td style="padding: 8px 0; font-weight: bold; width: 45%;">Case ID:</td><td style="padding: 8px 0;">{case_id[:8].upper()}</td></tr>
              <tr style="border-bottom: 1px solid #eee;"><td style="padding: 8px 0; font-weight: bold;">Missing Person:</td><td style="padding: 8px 0; font-size: 16px; font-weight: bold; color: #cc0000;">{missing_person_name}</td></tr>
              <tr style="border-bottom: 1px solid #eee;"><td style="padding: 8px 0; font-weight: bold;">Age / Gender:</td><td style="padding: 8px 0;">{age} / {gender}</td></tr>
              <tr style="border-bottom: 1px solid #eee;"><td style="padding: 8px 0; font-weight: bold;">Last Known Location:</td><td style="padding: 8px 0;">📍 {location}</td></tr>
              <tr style="border-bottom: 1px solid #eee;"><td style="padding: 8px 0; font-weight: bold;">AI Match Confidence:</td><td style="padding: 8px 0; color: #28a745; font-weight: bold; font-size: 18px;">{match_confidence:.0f}%</td></tr>
              <tr style="border-bottom: 1px solid #eee;"><td style="padding: 8px 0; font-weight: bold;">Family Contact:</td><td style="padding: 8px 0;">{contact_name}</td></tr>
              <tr><td style="padding: 8px 0; font-weight: bold;">Contact Phone:</td><td style="padding: 8px 0; font-size: 16px; font-weight: bold;">📞 {contact_phone}</td></tr>
            </table>
          </div>
          <div style="background: #fff3cd; border-radius: 8px; padding: 14px; font-size: 13px; color: #856404;">
            ⚠️ This is an AI-generated alert from TraceAI system. Confidence above 70% requires immediate verification. Please contact the family and investigate the reported location.
          </div>
        </div>
        <div style="background: #f8f9fa; padding: 20px 24px; text-align: center; border-top: 1px solid #dee2e6;">
          <p style="color: #999; font-size: 12px; margin: 0;">TraceAI Automated Alert System | Do not reply</p>
        </div>
      </div>
    </body>
    </html>
    """
    return _send(POLICE_EMAIL, subject, html_body)


def send_family_notification(
    to_email: str,
    family_name: str,
    missing_person_name: str,
    match_confidence: float,
    location: str,
    scan_time: str,
):
    """Send detailed notification to family with match info."""
    subject = f"📲 TraceAI Alert — Match Found for {missing_person_name}"
    html_body = f"""
    <html>
    <body style="font-family: Arial, sans-serif; background: #f4f4f4; padding: 20px;">
      <div style="max-width: 600px; margin: auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
        <div style="background: linear-gradient(135deg, #0d1828, #162236); padding: 30px; text-align: center;">
          <h1 style="color: #00d4ff; font-size: 28px; margin: 0; letter-spacing: 3px;">TraceAI</h1>
          <p style="color: #5a7a90; margin: 6px 0 0; font-size: 13px;">Missing Person AI Finder</p>
        </div>
        <div style="background: #d4edda; border-left: 5px solid #28a745; padding: 16px 24px;">
          <h2 style="color: #155724; margin: 0; font-size: 18px;">📲 Family Notification — Match Found</h2>
          <p style="color: #155724; margin: 6px 0 0; font-size: 14px;">Please review the match details below and take immediate action.</p>
        </div>
        <div style="padding: 30px 24px;">
          <p style="font-size: 16px; color: #333;">Dear <strong>{family_name}</strong>,</p>
          <p style="color: #555; line-height: 1.6;">
            We have found a <strong style="color: #28a745; font-size: 18px;">{match_confidence:.0f}% match</strong>
            for <strong>{missing_person_name}</strong> in our AI database scan.
          </p>
          <div style="background: #f8f9fa; border-radius: 10px; padding: 20px; margin: 20px 0; border: 1px solid #dee2e6;">
            <table style="width: 100%; font-size: 14px; color: #555;">
              <tr><td style="padding: 8px 0; font-weight: bold; width: 45%;">Person Name:</td><td style="padding: 8px 0;">{missing_person_name}</td></tr>
              <tr><td style="padding: 8px 0; font-weight: bold;">Match Confidence:</td><td style="padding: 8px 0; color: #28a745; font-weight: bold;">{match_confidence:.0f}%</td></tr>
              <tr><td style="padding: 8px 0; font-weight: bold;">Location:</td><td style="padding: 8px 0;">📍 {location}</td></tr>
              <tr><td style="padding: 8px 0; font-weight: bold;">Scan Time:</td><td style="padding: 8px 0;">{scan_time}</td></tr>
            </table>
          </div>
          <p style="color: #555;">Please <strong>contact police immediately</strong> and share this information. Login to TraceAI to see full match details.</p>
          <div style="background: #fff3cd; border-radius: 8px; padding: 14px; font-size: 13px; color: #856404; margin-top: 16px;">
            ⚠️ AI match — please verify in person before taking action.
          </div>
        </div>
        <div style="background: #f8f9fa; padding: 20px; text-align: center; border-top: 1px solid #dee2e6;">
          <p style="color: #999; font-size: 12px; margin: 0;">Automated message from TraceAI System.</p>
        </div>
      </div>
    </body>
    </html>
    """
    return _send(to_email, subject, html_body)


def send_location_alert(
    to_email: str,
    family_name: str,
    missing_person_name: str,
    location: str,
    match_confidence: float,
    latitude: float = None,
    longitude: float = None,
):
    """Send location alert with map link."""
    maps_link = ""
    if latitude and longitude:
        maps_link = f"https://www.google.com/maps?q={latitude},{longitude}"
    elif location:
        maps_link = f"https://www.google.com/maps/search/{location.replace(' ', '+')}"

    subject = f"📍 Location Alert — {missing_person_name} possibly spotted"
    html_body = f"""
    <html>
    <body style="font-family: Arial, sans-serif; background: #f4f4f4; padding: 20px;">
      <div style="max-width: 600px; margin: auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
        <div style="background: linear-gradient(135deg, #0d1828, #162236); padding: 30px; text-align: center;">
          <h1 style="color: #00d4ff; font-size: 28px; margin: 0; letter-spacing: 3px;">TraceAI</h1>
          <p style="color: #5a7a90; margin: 6px 0 0; font-size: 13px;">Missing Person AI Finder</p>
        </div>
        <div style="background: #cce5ff; border-left: 5px solid #004085; padding: 16px 24px;">
          <h2 style="color: #004085; margin: 0; font-size: 18px;">📍 Location Alert Activated</h2>
          <p style="color: #004085; margin: 6px 0 0; font-size: 14px;">A possible sighting has been recorded at the location below.</p>
        </div>
        <div style="padding: 30px 24px;">
          <p style="font-size: 16px; color: #333;">Dear <strong>{family_name}</strong>,</p>
          <p style="color: #555; line-height: 1.6;">
            <strong>{missing_person_name}</strong> has been possibly spotted with
            <strong style="color: #28a745;">{match_confidence:.0f}% confidence</strong> at the following location:
          </p>
          <div style="background: #e8f4fd; border: 2px solid #004085; border-radius: 10px; padding: 20px; margin: 20px 0; text-align: center;">
            <div style="font-size: 40px; margin-bottom: 10px;">📍</div>
            <div style="font-size: 20px; font-weight: bold; color: #004085;">{location}</div>
            <div style="font-size: 13px; color: #666; margin-top: 8px;">AI Match Confidence: {match_confidence:.0f}%</div>
            {f'<a href="{maps_link}" style="display: inline-block; margin-top: 14px; background: #004085; color: white; padding: 10px 24px; border-radius: 6px; text-decoration: none; font-weight: bold;">View on Google Maps</a>' if maps_link else ''}
          </div>
          <div style="background: #fff3cd; border-radius: 8px; padding: 14px; font-size: 13px; color: #856404;">
            ⚠️ Please verify this location in person. Contact police if confidence is above 70%.
          </div>
        </div>
        <div style="background: #f8f9fa; padding: 20px; text-align: center; border-top: 1px solid #dee2e6;">
          <p style="color: #999; font-size: 12px; margin: 0;">Automated location alert from TraceAI System.</p>
        </div>
      </div>
    </body>
    </html>
    """
    return _send(to_email, subject, html_body)


def send_report_confirmation(to_email: str, family_name: str, person_name: str, case_id: str):
    """Send confirmation email when a missing person is reported."""
    subject = f"✅ Missing Person Report Submitted — {person_name}"
    html_body = f"""
    <html>
    <body style="font-family: Arial, sans-serif; background: #f4f4f4; padding: 20px;">
      <div style="max-width: 600px; margin: auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1);">
        <div style="background: linear-gradient(135deg, #0d1828, #162236); padding: 30px; text-align: center;">
          <h1 style="color: #00d4ff; font-size: 28px; margin: 0; letter-spacing: 3px;">TraceAI</h1>
          <p style="color: #5a7a90; margin: 6px 0 0; font-size: 13px;">Missing Person AI Finder</p>
        </div>
        <div style="padding: 30px 24px;">
          <p style="font-size: 16px; color: #333;">Dear <strong>{family_name}</strong>,</p>
          <p style="color: #555; line-height: 1.6;">
            Your missing person report for <strong>{person_name}</strong> has been successfully submitted.
          </p>
          <div style="background: #d4edda; border: 1px solid #c3e6cb; border-radius: 10px; padding: 20px; margin: 20px 0;">
            <h3 style="color: #155724; margin: 0 0 12px;">✅ Report Confirmed</h3>
            <p style="color: #155724; margin: 0; font-size: 14px;">
              <strong>Case ID:</strong> {case_id[:8].upper()}<br>
              <strong>Person:</strong> {person_name}<br>
              <strong>Status:</strong> Active — AI scanning enabled
            </p>
          </div>
        </div>
        <div style="background: #f8f9fa; padding: 20px; text-align: center; border-top: 1px solid #dee2e6;">
          <p style="color: #999; font-size: 12px; margin: 0;">Automated message from TraceAI System.</p>
        </div>
      </div>
    </body>
    </html>
    """
    return _send(to_email, subject, html_body)