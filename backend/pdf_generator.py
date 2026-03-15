"""
TraceAI - PDF Report Generator
Install: pip install reportlab qrcode pillow
"""

import os
import io
from datetime import datetime
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image as RLImage
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT

try:
    import qrcode
    QR_AVAILABLE = True
except ImportError:
    QR_AVAILABLE = False

CYAN      = colors.HexColor("#00D4FF")
DARK_BG   = colors.HexColor("#0D1828")
DARK_CARD = colors.HexColor("#0F2035")
GREEN     = colors.HexColor("#00FF9D")
ORANGE    = colors.HexColor("#FF6B35")
WHITE     = colors.white
GRAY      = colors.HexColor("#8899AA")


def make_qr(data):
    if not QR_AVAILABLE:
        return None
    qr = qrcode.QRCode(version=1, box_size=4, border=2)
    qr.add_data(data)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return buf


def confidence_color(conf):
    if conf >= 80:
        return GREEN
    elif conf >= 55:
        return ORANGE
    return colors.HexColor("#FF3366")


def generate_scan_report(scan_data, person_data, output_path, query_photo_path=None):
    doc = SimpleDocTemplate(
        output_path,
        pagesize=A4,
        leftMargin=15*mm, rightMargin=15*mm,
        topMargin=22*mm, bottomMargin=15*mm,
    )

    story = []

    # ── Styles ────────────────────────────────────────────────────────────────
    title_style   = ParagraphStyle("title",   fontSize=20, textColor=CYAN,  fontName="Helvetica-Bold", spaceAfter=2,  alignment=TA_CENTER)
    sub_style     = ParagraphStyle("sub",     fontSize=9,  textColor=GRAY,  fontName="Helvetica",      spaceAfter=4,  alignment=TA_CENTER)
    section_style = ParagraphStyle("section", fontSize=10, textColor=CYAN,  fontName="Helvetica-Bold", spaceBefore=8, spaceAfter=4)
    field_label   = ParagraphStyle("label",   fontSize=7,  textColor=GRAY,  fontName="Helvetica",      spaceAfter=1)
    field_value   = ParagraphStyle("value",   fontSize=9,  textColor=WHITE, fontName="Helvetica-Bold", spaceAfter=4)
    normal_w      = ParagraphStyle("nw",      fontSize=8,  textColor=WHITE, fontName="Helvetica",      leading=11)

    # ── Header ────────────────────────────────────────────────────────────────
    story.append(Paragraph("TRACEAI", title_style))
    story.append(Paragraph("MISSING PERSON IDENTIFICATION REPORT", sub_style))
    story.append(Spacer(1, 3*mm))

    now     = datetime.utcnow().strftime("%d %b %Y, %H:%M UTC")
    scan_id = scan_data.get("scan_id", "N/A")[:16].upper()

    header_data = [[
        Paragraph(f"REPORT ID: {scan_id}", normal_w),
        Paragraph(f"GENERATED: {now}", normal_w),
        Paragraph("STATUS: OFFICIAL", normal_w),
    ]]
    header_table = Table(header_data, colWidths=[60*mm, 80*mm, 40*mm])
    header_table.setStyle(TableStyle([
        ("BACKGROUND", (0,0), (-1,-1), DARK_CARD),
        ("TEXTCOLOR",  (0,0), (-1,-1), WHITE),
        ("PADDING",    (0,0), (-1,-1), 6),
        ("GRID",       (0,0), (-1,-1), 0.5, CYAN),
    ]))
    story.append(header_table)
    story.append(Spacer(1, 5*mm))

    # ── Missing Person Details ────────────────────────────────────────────────
    story.append(Paragraph("// MISSING PERSON DETAILS", section_style))

    name     = person_data.get("name", "Unknown")
    age      = person_data.get("age", "N/A")
    gender   = person_data.get("gender", "N/A")
    location = person_data.get("last_seen_location", "N/A")
    date     = person_data.get("last_seen_date", "N/A")
    desc     = person_data.get("description", "No description provided.")
    photo_p  = person_data.get("photo_path", "")

    info_col = [
        [Paragraph("FULL NAME",           field_label), Paragraph(str(name),     field_value)],
        [Paragraph("AGE / GENDER",        field_label), Paragraph(f"{age} / {gender}", field_value)],
        [Paragraph("LAST SEEN LOCATION",  field_label), Paragraph(str(location), field_value)],
        [Paragraph("MISSING SINCE",       field_label), Paragraph(str(date),     field_value)],
        [Paragraph("DESCRIPTION",         field_label), Paragraph(str(desc or "—"), normal_w)],
    ]
    info_table = Table(info_col, colWidths=[40*mm, 95*mm])
    info_table.setStyle(TableStyle([
        ("BACKGROUND", (0,0), (-1,-1), DARK_CARD),
        ("PADDING",    (0,0), (-1,-1), 5),
        ("GRID",       (0,0), (-1,-1), 0.3, colors.HexColor("#1A3050")),
        ("VALIGN",     (0,0), (-1,-1), "TOP"),
    ]))

    photo_cell = _make_photo_cell(photo_p, 42*mm, 52*mm, "REGISTERED PHOTO")
    person_layout = Table([[photo_cell, info_table]], colWidths=[48*mm, 132*mm])
    person_layout.setStyle(TableStyle([
        ("VALIGN",       (0,0), (-1,-1), "TOP"),
        ("LEFTPADDING",  (1,0), (1,0),   4),
        ("RIGHTPADDING", (0,0), (0,0),   4),
    ]))
    story.append(person_layout)
    story.append(Spacer(1, 5*mm))

    # ── Contact ───────────────────────────────────────────────────────────────
    story.append(Paragraph("// CONTACT INFORMATION", section_style))
    contact_data = [
        ["CONTACT NAME", "PHONE", "EMAIL"],
        [
            person_data.get("contact_name",  "N/A"),
            person_data.get("contact_phone", "N/A"),
            person_data.get("contact_email", "N/A"),
        ],
    ]
    contact_table = Table(contact_data, colWidths=[60*mm, 55*mm, 65*mm])
    contact_table.setStyle(TableStyle([
        ("BACKGROUND", (0,0), (-1,0),  CYAN),
        ("TEXTCOLOR",  (0,0), (-1,0),  DARK_BG),
        ("FONTNAME",   (0,0), (-1,0),  "Helvetica-Bold"),
        ("FONTSIZE",   (0,0), (-1,0),  8),
        ("BACKGROUND", (0,1), (-1,-1), DARK_CARD),
        ("TEXTCOLOR",  (0,1), (-1,-1), WHITE),
        ("FONTSIZE",   (0,1), (-1,-1), 9),
        ("PADDING",    (0,0), (-1,-1), 7),
        ("GRID",       (0,0), (-1,-1), 0.5, colors.HexColor("#1A3050")),
    ]))
    story.append(contact_table)
    story.append(Spacer(1, 5*mm))

    # ── Scan Results ──────────────────────────────────────────────────────────
    story.append(Paragraph("// AI SCAN RESULTS", section_style))

    matches       = scan_data.get("matches", [])
    total_scanned = scan_data.get("total_scanned", 0)
    scan_time     = scan_data.get("scan_time", 0)
    scan_location = scan_data.get("location", "N/A")
    match_count   = len(matches)
    summary_color = GREEN if match_count > 0 else ORANGE
    summary_text  = f"{match_count} MATCH{'ES' if match_count != 1 else ''} FOUND" if match_count > 0 else "NO MATCHES FOUND"

    summary_data = [[
        Paragraph(f"{summary_text}", ParagraphStyle("s", fontSize=11, textColor=summary_color, fontName="Helvetica-Bold")),
        Paragraph(f"Records Scanned: {total_scanned}", normal_w),
        Paragraph(f"Scan Time: {scan_time}s", normal_w),
        Paragraph(f"Location: {scan_location or 'N/A'}", normal_w),
    ]]
    summary_table = Table(summary_data, colWidths=[65*mm, 45*mm, 35*mm, 35*mm])
    summary_table.setStyle(TableStyle([
        ("BACKGROUND", (0,0), (-1,-1), DARK_CARD),
        ("PADDING",    (0,0), (-1,-1), 7),
        ("GRID",       (0,0), (-1,-1), 0.5, colors.HexColor("#1A3050")),
        ("VALIGN",     (0,0), (-1,-1), "MIDDLE"),
    ]))
    story.append(summary_table)
    story.append(Spacer(1, 3*mm))

    # ── Match Cards — FIXED: no overlap ──────────────────────────────────────
    for i, m in enumerate(matches):
        conf   = m.get("confidence", 0) if isinstance(m, dict) else getattr(m, "confidence", 0)
        mname  = m.get("name", "Unknown") if isinstance(m, dict) else getattr(m, "name", "Unknown")
        mloc   = m.get("last_seen_location", "N/A") if isinstance(m, dict) else getattr(m, "last_seen_location", "N/A")
        mage   = m.get("age", "N/A") if isinstance(m, dict) else getattr(m, "age", "N/A")
        mphoto = m.get("photo_path", "") if isinstance(m, dict) else getattr(m, "photo_path", "")
        mdist  = m.get("distance", 0) if isinstance(m, dict) else getattr(m, "distance", 0)
        cc     = confidence_color(conf)

        # Photo — smaller
        match_photo = _make_photo_cell(mphoto, 30*mm, 36*mm, f"MATCH #{i+1}")

        # Info column
        match_info_data = [
            [Paragraph(f"Match #{i+1} — {mname}", ParagraphStyle("mn", fontSize=10, textColor=cc, fontName="Helvetica-Bold"))],
            [Paragraph(f"Location: {mloc}   |   Age: {mage}", normal_w)],
            [Paragraph(f"Distance Score: {round(mdist, 4)}", normal_w)],
            [_confidence_bar(conf, cc)],
        ]
        match_info = Table(match_info_data, colWidths=[110*mm])
        match_info.setStyle(TableStyle([
            ("PADDING", (0,0), (-1,-1), 4),
            ("VALIGN",  (0,0), (-1,-1), "TOP"),
        ]))

        # ✅ Confidence % — fixed font size to avoid overlap
        conf_data = [
            [Paragraph(f"{conf}%", ParagraphStyle("cp", fontSize=18, textColor=cc, fontName="Helvetica-Bold", alignment=TA_CENTER))],
            [Paragraph("MATCH",   ParagraphStyle("cm", fontSize=7,  textColor=GRAY, fontName="Helvetica",      alignment=TA_CENTER))],
        ]
        conf_cell = Table(conf_data, colWidths=[30*mm])
        conf_cell.setStyle(TableStyle([
            ("ALIGN",   (0,0), (-1,-1), "CENTER"),
            ("VALIGN",  (0,0), (-1,-1), "MIDDLE"),
            ("PADDING", (0,0), (-1,-1), 4),
        ]))

        # Card — colWidths must add up to ~180mm (A4 - margins)
        card = Table([[match_photo, match_info, conf_cell]], colWidths=[36*mm, 114*mm, 30*mm])
        card.setStyle(TableStyle([
            ("BACKGROUND", (0,0), (-1,-1), DARK_CARD),
            ("GRID",       (0,0), (-1,-1), 0.5, cc),
            ("PADDING",    (0,0), (-1,-1), 6),
            ("VALIGN",     (0,0), (-1,-1), "MIDDLE"),
        ]))
        story.append(card)
        story.append(Spacer(1, 3*mm))

    # ── Scan Photo + QR ───────────────────────────────────────────────────────
    story.append(Spacer(1, 3*mm))
    story.append(Paragraph("// SCAN PHOTO & VERIFICATION", section_style))

    qr_buf  = make_qr(f"TraceAI Report | ID: {scan_id} | {now}")
    qr_cell = Spacer(35*mm, 35*mm)
    if qr_buf:
        qr_cell = RLImage(qr_buf, width=35*mm, height=35*mm)

    scan_photo_cell = _make_photo_cell(query_photo_path, 35*mm, 42*mm, "SCAN PHOTO") if query_photo_path else Spacer(35*mm, 42*mm)

    legal = Table([
        [Paragraph("LEGAL NOTICE", ParagraphStyle("ln", fontSize=8, textColor=CYAN, fontName="Helvetica-Bold"))],
        [Paragraph(
            "This report is generated by TraceAI AI system. Match results are based on facial similarity "
            "analysis and should be verified by authorized personnel before taking action. "
            "Confidence scores above 80% indicate high probability match.",
            ParagraphStyle("lnt", fontSize=7, textColor=GRAY, fontName="Helvetica", leading=10)
        )],
        [Spacer(1, 3)],
        [Paragraph(f"Generated: {now}", ParagraphStyle("gn", fontSize=7, textColor=GRAY, fontName="Helvetica"))],
        [Paragraph("TraceAI v1.0 | Powered by DeepFace Facenet512", ParagraphStyle("pn", fontSize=7, textColor=GRAY, fontName="Helvetica"))],
    ], colWidths=[82*mm])

    bottom_row = Table([[scan_photo_cell, Spacer(5*mm,1), qr_cell, Spacer(5*mm,1), legal]],
                       colWidths=[40*mm, 5*mm, 40*mm, 5*mm, 90*mm])
    bottom_row.setStyle(TableStyle([("VALIGN", (0,0), (-1,-1), "TOP")]))
    story.append(bottom_row)

    # ── Background ────────────────────────────────────────────────────────────
    def _bg(canv, doc):
        canv.saveState()
        canv.setFillColor(DARK_BG)
        canv.rect(0, 0, A4[0], A4[1], fill=1, stroke=0)
        canv.setFillColor(CYAN)
        canv.rect(0, A4[1]-6*mm, A4[0], 6*mm, fill=1, stroke=0)
        canv.setFillColor(DARK_CARD)
        canv.rect(0, 0, A4[0], 8*mm, fill=1, stroke=0)
        canv.setFillColor(GRAY)
        canv.setFont("Helvetica", 7)
        canv.drawString(15*mm, 3*mm, f"TraceAI Missing Person Report | {now} | CONFIDENTIAL")
        canv.restoreState()

    doc.build(story, onFirstPage=_bg, onLaterPages=_bg)
    return output_path


def _make_photo_cell(photo_path, w, h, label):
    label_style = ParagraphStyle("pl", fontSize=7, textColor=CYAN, fontName="Helvetica-Bold", alignment=TA_CENTER)
    if photo_path and os.path.exists(photo_path):
        try:
            img  = RLImage(photo_path, width=w, height=h)
            cell = Table([[img], [Paragraph(label, label_style)]], colWidths=[w])
            cell.setStyle(TableStyle([
                ("ALIGN",   (0,0), (-1,-1), "CENTER"),
                ("PADDING", (0,0), (-1,-1), 2),
            ]))
            return cell
        except Exception:
            pass
    placeholder = Table(
        [[Paragraph(label, ParagraphStyle("ph", fontSize=8, textColor=GRAY, fontName="Helvetica", alignment=TA_CENTER))]],
        colWidths=[w], rowHeights=[h]
    )
    placeholder.setStyle(TableStyle([
        ("BACKGROUND", (0,0), (-1,-1), colors.HexColor("#0F2035")),
        ("ALIGN",      (0,0), (-1,-1), "CENTER"),
        ("VALIGN",     (0,0), (-1,-1), "MIDDLE"),
        ("GRID",       (0,0), (-1,-1), 0.5, colors.HexColor("#1A3050")),
    ]))
    return placeholder


def _confidence_bar(conf, color):
    filled = max(1, int(conf))
    empty  = 100 - filled
    bar = Table([[""]], colWidths=[filled * 1.1], rowHeights=[5])
    bar.setStyle(TableStyle([("BACKGROUND", (0,0), (-1,-1), color)]))
    wrapper = Table([[bar, ""]], colWidths=[filled*1.1, empty*1.1], rowHeights=[7])
    wrapper.setStyle(TableStyle([
        ("BACKGROUND", (1,0), (1,0), colors.HexColor("#1A3050")),
        ("VALIGN",     (0,0), (-1,-1), "MIDDLE"),
    ]))
    return wrapper  