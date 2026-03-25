"""
TraceAI - Email Service with detected location + coordinates
"""
import smtplib, os
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from dotenv import load_dotenv
load_dotenv()

SENDER   = os.getenv("EMAIL_SENDER", "")
PASSWORD = os.getenv("EMAIL_PASSWORD", "")
POLICE   = os.getenv("POLICE_EMAIL", "")

def _send(to, subject, html):
    if not SENDER or not PASSWORD:
        print("Email not configured in .env"); return
    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"]    = f"TraceAI AI <{SENDER}>"
    msg["To"]      = to
    msg.attach(MIMEText(html, "html"))
    with smtplib.SMTP_SSL("smtp.gmail.com", 465) as s:
        s.login(SENDER, PASSWORD)
        s.sendmail(SENDER, to, msg.as_string())
    print(f"Email sent to {to}")

def _wrap(content):
    return f"""<!DOCTYPE html><html><body style="margin:0;padding:0;background:#0d0d12;font-family:Inter,Arial,sans-serif">
<div style="max-width:580px;margin:0 auto;padding:32px 20px">
{content}
<div style="margin-top:32px;padding-top:20px;border-top:1px solid rgba(255,255,255,0.08);text-align:center;color:#63636e;font-size:12px">
  <p>TraceAI AI System — Missing Person Finder</p>
  <p>Automated alert — do not reply</p>
</div>
</div></body></html>"""

def _maps(location, coords):
    if coords: return f"https://maps.google.com/?q={coords}"
    return f"https://maps.google.com/?q={location.replace(' ','+')}"

def _conf_badge(c):
    col = "#22c55e" if c>=80 else "#ffcf52" if c>=55 else "#ff4d4d"
    bg  = "rgba(34,197,94,0.15)" if c>=80 else "rgba(255,207,82,0.15)" if c>=55 else "rgba(255,77,77,0.15)"
    return f'<span style="background:{bg};color:{col};padding:4px 14px;border-radius:20px;font-weight:700;font-size:15px">{c}%</span>'

def _location_block(location, coords):
    maps = _maps(location, coords)
    return f"""
<div style="background:rgba(34,197,94,0.08);border:1px solid rgba(34,197,94,0.25);border-radius:12px;padding:20px;margin:16px 0">
  <p style="color:#22c55e;font-weight:700;font-size:13px;margin:0 0 8px;text-transform:uppercase;letter-spacing:1px">📍 Detected Location</p>
  <p style="color:#fff;font-weight:700;font-size:20px;margin:0 0 6px">{location}</p>
  {"<p style='color:#a0a0ab;font-family:monospace;font-size:12px;margin:0 0 14px'>🌐 " + coords + "</p>" if coords else "<div style='margin-bottom:14px'></div>"}
  <a href="{maps}" style="display:inline-block;background:#6c5dd3;color:#fff;padding:10px 20px;border-radius:10px;text-decoration:none;font-weight:700;font-size:13px">
    📍 View on Google Maps
  </a>
</div>"""

# ─────────────────────────────────────────────────────────────────────────────

def send_match_email(to, name, confidence, location, coordinates=""):
    html = _wrap(f"""
<div style="background:linear-gradient(135deg,#6c5dd3,#4da3ff);border-radius:16px;padding:28px;text-align:center;margin-bottom:24px">
  <div style="font-size:44px">🔍</div>
  <h1 style="margin:8px 0 4px;color:#fff;font-size:24px;font-weight:900">Match Found!</h1>
  <p style="margin:0;color:rgba(255,255,255,0.85);font-size:14px">TraceAI AI has detected a missing person</p>
</div>
<div style="background:#111118;border:1px solid rgba(255,255,255,0.08);border-radius:14px;padding:24px;margin-bottom:16px">
  <p style="color:#a0a0ab;font-size:13px;margin:0 0 6px">Person Name</p>
  <p style="color:#fff;font-weight:700;font-size:20px;margin:0 0 16px">{name}</p>
  <p style="color:#a0a0ab;font-size:13px;margin:0 0 8px">AI Confidence Score</p>
  {_conf_badge(confidence)}
</div>
{_location_block(location, coordinates)}
<div style="background:rgba(255,77,77,0.08);border:1px solid rgba(255,77,77,0.2);border-radius:12px;padding:16px;text-align:center">
  <p style="color:#ff4d4d;font-weight:700;margin:0">⚠️ Contact authorities immediately and proceed to the detected location</p>
</div>""")
    _send(to, f"🚨 Match Found: {name} detected at {location} — {confidence}%", html)


def send_report_confirmation(to, person_name, contact_name):
    html = _wrap(f"""
<div style="background:linear-gradient(135deg,#6c5dd3,#22c55e);border-radius:16px;padding:28px;text-align:center;margin-bottom:24px">
  <div style="font-size:44px">✅</div>
  <h1 style="margin:8px 0 4px;color:#fff;font-size:22px;font-weight:900">Report Registered!</h1>
</div>
<div style="background:#111118;border:1px solid rgba(255,255,255,0.08);border-radius:14px;padding:24px">
  <p style="color:#a0a0ab;font-size:14px;margin:0 0 12px">Dear <b style="color:#fff">{contact_name}</b>,</p>
  <p style="color:#a0a0ab;font-size:14px;margin:0 0 20px">
    Report for <b style="color:#6c5dd3">{person_name}</b> has been registered in TraceAI database.
  </p>
  <div style="background:rgba(108,93,211,0.1);border-radius:10px;padding:16px">
    <p style="color:#6c5dd3;font-weight:700;font-size:13px;margin:0 0 10px">What happens next?</p>
    <ul style="color:#a0a0ab;font-size:13px;margin:0;padding-left:20px;line-height:2.2">
      <li>AI scans CCTV feeds automatically every 5 seconds</li>
      <li>You receive an email alert on any face match</li>
      <li>Police is notified automatically with GPS location</li>
    </ul>
  </div>
</div>""")
    _send(to, f"✅ Report Registered — {person_name} | TraceAI", html)


def send_police_alert(name, confidence, location, scan_id, coordinates=""):
    if not POLICE:
        print("POLICE_EMAIL not set in .env"); return
    maps = _maps(location, coordinates)
    html = _wrap(f"""
<div style="background:linear-gradient(135deg,#ff4d4d,#ff7135);border-radius:16px;padding:28px;text-align:center;margin-bottom:24px">
  <div style="font-size:44px">🚔</div>
  <h1 style="margin:8px 0 4px;color:#fff;font-size:26px;font-weight:900;letter-spacing:2px">POLICE ALERT</h1>
  <p style="margin:0;color:rgba(255,255,255,0.9);font-size:14px">TraceAI AI — Immediate Action Required</p>
</div>
<div style="background:#111118;border:1px solid rgba(255,77,77,0.3);border-radius:14px;padding:24px;margin-bottom:16px">
  <table style="width:100%;border-collapse:collapse">
    <tr style="border-bottom:1px solid rgba(255,255,255,0.05)">
      <td style="padding:12px 0;color:#a0a0ab;font-size:13px;width:150px">Person Name</td>
      <td style="padding:12px 0;color:#fff;font-weight:700;font-size:17px">{name}</td>
    </tr>
    <tr style="border-bottom:1px solid rgba(255,255,255,0.05)">
      <td style="padding:12px 0;color:#a0a0ab;font-size:13px">AI Confidence</td>
      <td style="padding:12px 0">{_conf_badge(confidence)}</td>
    </tr>
    <tr style="border-bottom:1px solid rgba(255,255,255,0.05)">
      <td style="padding:12px 0;color:#a0a0ab;font-size:13px">Detected Location</td>
      <td style="padding:12px 0;color:#22c55e;font-weight:700;font-size:16px">{location}</td>
    </tr>
    {"<tr style='border-bottom:1px solid rgba(255,255,255,0.05)'><td style='padding:12px 0;color:#a0a0ab;font-size:13px'>GPS Coordinates</td><td style='padding:12px 0;color:#a0a0ab;font-family:monospace;font-size:13px'>" + coordinates + "</td></tr>" if coordinates else ""}
    <tr>
      <td style="padding:12px 0;color:#a0a0ab;font-size:13px">Scan ID</td>
      <td style="padding:12px 0;color:#63636e;font-family:monospace;font-size:12px">{scan_id}</td>
    </tr>
  </table>
</div>
<div style="text-align:center;margin-bottom:16px">
  <a href="{maps}" style="display:inline-block;background:#6c5dd3;color:#fff;padding:14px 36px;border-radius:12px;text-decoration:none;font-weight:700;font-size:15px;letter-spacing:1px">
    📍 View Location on Google Maps
  </a>
</div>
<div style="background:rgba(255,77,77,0.08);border:1px solid rgba(255,77,77,0.2);border-radius:12px;padding:16px;text-align:center">
  <p style="color:#ff4d4d;font-weight:700;font-size:14px;margin:0">⚠️ Dispatch officers to the detected location immediately</p>
</div>""")
    _send(POLICE, f"🚔 POLICE ALERT: {name} at {location} — {confidence}% Match", html)


def send_family_notification(to, contact, name, confidence, location, coordinates=""):
    maps = _maps(location, coordinates)
    html = _wrap(f"""
<div style="background:linear-gradient(135deg,#6c5dd3,#22c55e);border-radius:16px;padding:28px;text-align:center;margin-bottom:24px">
  <div style="font-size:44px">💚</div>
  <h1 style="margin:8px 0 4px;color:#fff;font-size:22px;font-weight:900">Great News!</h1>
  <p style="margin:0;color:rgba(255,255,255,0.9)">Your family member has been spotted</p>
</div>
<div style="background:#111118;border:1px solid rgba(255,255,255,0.08);border-radius:14px;padding:24px;margin-bottom:16px">
  <p style="color:#a0a0ab;font-size:14px;margin:0 0 12px">Dear <b style="color:#fff">{contact or 'Family'}</b>,</p>
  <p style="color:#a0a0ab;font-size:14px;margin:0 0 4px">TraceAI AI has spotted:</p>
  <p style="color:#6c5dd3;font-weight:700;font-size:22px;margin:0 0 8px">{name}</p>
  <p style="color:#a0a0ab;font-size:13px;margin:0">Confidence: {_conf_badge(confidence)}</p>
</div>
{_location_block(location, coordinates)}
<div style="background:rgba(255,207,82,0.08);border:1px solid rgba(255,207,82,0.2);border-radius:12px;padding:16px">
  <p style="color:#ffcf52;font-weight:700;font-size:14px;margin:0 0 10px">⚠️ Immediate Steps</p>
  <ul style="color:#a0a0ab;font-size:13px;margin:0;padding-left:20px;line-height:2.2">
    <li>Contact police: <b style="color:#fff">112</b></li>
    <li>Go to the detected location immediately</li>
    <li>Carry identity documents</li>
  </ul>
</div>""")
    _send(to, f"💚 {name} Has Been Spotted at {location}! — TraceAI", html)


def send_location_alert(to, name, location, coords=""):
    maps = _maps(location, coords)
    html = _wrap(f"""
<div style="background:linear-gradient(135deg,#ffcf52,#ff7135);border-radius:16px;padding:28px;text-align:center;margin-bottom:24px">
  <div style="font-size:44px">📍</div>
  <h1 style="margin:8px 0 4px;color:#fff;font-size:22px;font-weight:900">Location Alert</h1>
  <p style="margin:0;color:rgba(255,255,255,0.9)">Live GPS location detected</p>
</div>
<div style="background:#111118;border:1px solid rgba(255,207,82,0.2);border-radius:14px;padding:24px;margin-bottom:16px">
  <p style="color:#a0a0ab;font-size:13px;margin:0 0 4px">Person</p>
  <p style="color:#fff;font-weight:700;font-size:18px;margin:0 0 20px">{name}</p>
  <p style="color:#a0a0ab;font-size:13px;margin:0 0 4px">Currently Detected At</p>
  <p style="color:#22c55e;font-weight:700;font-size:20px;margin:0 0 6px">{location}</p>
  {"<p style='color:#a0a0ab;font-family:monospace;font-size:12px;margin:0 0 16px'>🌐 " + coords + "</p>" if coords else "<div style='margin-bottom:16px'></div>"}
  <a href="{maps}" style="display:inline-block;background:#6c5dd3;color:#fff;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:700;font-size:14px">
    📍 Open in Google Maps
  </a>
</div>""")
    _send(to, f"📍 Location Alert: {name} at {location} — TraceAI", html)