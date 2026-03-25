"""
TraceAI - PDF Report Generator
"""
import os, io
from datetime import datetime
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Image as RLImage
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_CENTER, TA_LEFT

try:
    import qrcode
    QR_OK = True
except ImportError:
    QR_OK = False

PURPLE = colors.HexColor("#6c5dd3")
BG     = colors.HexColor("#0d0d12")
CARD   = colors.HexColor("#111118")
WHITE  = colors.white
GRAY   = colors.HexColor("#a0a0ab")
GREEN  = colors.HexColor("#22c55e")
RED    = colors.HexColor("#ff4d4d")
YELLOW = colors.HexColor("#ffcf52")


def conf_color(c):
    if c >= 80: return GREEN
    if c >= 55: return YELLOW
    return RED


def make_qr(data):
    if not QR_OK: return None
    qr = qrcode.QRCode(version=1, box_size=4, border=2)
    qr.add_data(data); qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    buf = io.BytesIO(); img.save(buf, format="PNG"); buf.seek(0)
    return buf


def photo_cell(path, w, h, label):
    ls = ParagraphStyle("l", fontSize=7, textColor=PURPLE, fontName="Helvetica-Bold", alignment=TA_CENTER)
    if path and os.path.exists(path):
        try:
            cell = Table([[RLImage(path, width=w, height=h)],[Paragraph(label,ls)]], colWidths=[w])
            cell.setStyle(TableStyle([("ALIGN",(0,0),(-1,-1),"CENTER"),("PADDING",(0,0),(-1,-1),2)]))
            return cell
        except: pass
    ph = Table([[Paragraph(label, ParagraphStyle("ph",fontSize=8,textColor=GRAY,fontName="Helvetica",alignment=TA_CENTER))]], colWidths=[w], rowHeights=[h])
    ph.setStyle(TableStyle([("BACKGROUND",(0,0),(-1,-1),CARD),("ALIGN",(0,0),(-1,-1),"CENTER"),("VALIGN",(0,0),(-1,-1),"MIDDLE"),("GRID",(0,0),(-1,-1),0.5,colors.HexColor("#1a1a2e"))]))
    return ph


def generate_scan_report(scan_data, person_data, output_path, query_photo_path=None):
    doc = SimpleDocTemplate(output_path, pagesize=A4,
        leftMargin=15*mm, rightMargin=15*mm, topMargin=22*mm, bottomMargin=15*mm)

    title_s   = ParagraphStyle("t",  fontSize=20, textColor=PURPLE, fontName="Helvetica-Bold", spaceAfter=2, alignment=TA_CENTER)
    sub_s     = ParagraphStyle("s",  fontSize=9,  textColor=GRAY,   fontName="Helvetica",      spaceAfter=4, alignment=TA_CENTER)
    sec_s     = ParagraphStyle("sc", fontSize=10, textColor=PURPLE, fontName="Helvetica-Bold", spaceBefore=8, spaceAfter=4)
    label_s   = ParagraphStyle("lb", fontSize=7,  textColor=GRAY,   fontName="Helvetica",      spaceAfter=1)
    val_s     = ParagraphStyle("vl", fontSize=9,  textColor=WHITE,  fontName="Helvetica-Bold", spaceAfter=4)
    normal_s  = ParagraphStyle("nm", fontSize=8,  textColor=WHITE,  fontName="Helvetica",      leading=11)

    now     = datetime.utcnow().strftime("%d %b %Y, %H:%M UTC")
    scan_id = scan_data.get("scan_id","N/A")[:16].upper()
    story   = []

    story.append(Paragraph("TRACEAI", title_s))
    story.append(Paragraph("MISSING PERSON IDENTIFICATION REPORT", sub_s))
    story.append(Spacer(1, 3*mm))

    ht = Table([[
        Paragraph(f"REPORT: {scan_id}", normal_s),
        Paragraph(f"DATE: {now}", normal_s),
        Paragraph("STATUS: OFFICIAL", normal_s),
    ]], colWidths=[60*mm,80*mm,40*mm])
    ht.setStyle(TableStyle([("BACKGROUND",(0,0),(-1,-1),CARD),("PADDING",(0,0),(-1,-1),6),("GRID",(0,0),(-1,-1),0.5,PURPLE)]))
    story.append(ht); story.append(Spacer(1,5*mm))

    story.append(Paragraph("// MISSING PERSON DETAILS", sec_s))
    p = person_data
    info = Table([
        [Paragraph("FULL NAME",     label_s), Paragraph(str(p.get("name","?")),       val_s)],
        [Paragraph("AGE / GENDER",  label_s), Paragraph(f"{p.get('age','?')} / {p.get('gender','?')}", val_s)],
        [Paragraph("LAST SEEN",     label_s), Paragraph(str(p.get("last_seen_location","?")), val_s)],
        [Paragraph("MISSING SINCE", label_s), Paragraph(str(p.get("last_seen_date","?")),     val_s)],
        [Paragraph("DESCRIPTION",   label_s), Paragraph(str(p.get("description","—")),        normal_s)],
    ], colWidths=[38*mm, 95*mm])
    info.setStyle(TableStyle([("BACKGROUND",(0,0),(-1,-1),CARD),("PADDING",(0,0),(-1,-1),5),("GRID",(0,0),(-1,-1),0.3,colors.HexColor("#1a1a2e")),("VALIGN",(0,0),(-1,-1),"TOP")]))
    layout = Table([[photo_cell(p.get("photo_path",""),42*mm,52*mm,"PHOTO"), info]], colWidths=[48*mm,132*mm])
    layout.setStyle(TableStyle([("VALIGN",(0,0),(-1,-1),"TOP"),("LEFTPADDING",(1,0),(1,0),4)]))
    story.append(layout); story.append(Spacer(1,5*mm))

    story.append(Paragraph("// CONTACT INFORMATION", sec_s))
    ct = Table([["CONTACT","PHONE","EMAIL"],[p.get("contact_name","?"),p.get("contact_phone","?"),p.get("contact_email","?")]], colWidths=[60*mm,55*mm,65*mm])
    ct.setStyle(TableStyle([("BACKGROUND",(0,0),(-1,0),PURPLE),("TEXTCOLOR",(0,0),(-1,0),WHITE),("FONTNAME",(0,0),(-1,0),"Helvetica-Bold"),("FONTSIZE",(0,0),(-1,-1),9),("BACKGROUND",(0,1),(-1,-1),CARD),("TEXTCOLOR",(0,1),(-1,-1),WHITE),("PADDING",(0,0),(-1,-1),7),("GRID",(0,0),(-1,-1),0.5,colors.HexColor("#1a1a2e"))]))
    story.append(ct); story.append(Spacer(1,5*mm))

    story.append(Paragraph("// AI SCAN RESULTS", sec_s))
    matches     = scan_data.get("matches",[])
    total       = scan_data.get("total_scanned",0)
    st          = scan_data.get("scan_time",0)
    loc         = scan_data.get("location","N/A")
    mcount      = len(matches)
    sc          = GREEN if mcount>0 else YELLOW
    sm_text     = f"{mcount} MATCH{'ES' if mcount!=1 else ''} FOUND" if mcount>0 else "NO MATCHES"
    sm = Table([[Paragraph(sm_text,ParagraphStyle("sm",fontSize=11,textColor=sc,fontName="Helvetica-Bold")),
        Paragraph(f"Scanned: {total}",normal_s),Paragraph(f"Time: {st}s",normal_s),Paragraph(f"Location: {loc}",normal_s)]],
        colWidths=[65*mm,40*mm,30*mm,45*mm])
    sm.setStyle(TableStyle([("BACKGROUND",(0,0),(-1,-1),CARD),("PADDING",(0,0),(-1,-1),7),("GRID",(0,0),(-1,-1),0.5,colors.HexColor("#1a1a2e")),("VALIGN",(0,0),(-1,-1),"MIDDLE")]))
    story.append(sm); story.append(Spacer(1,3*mm))

    for i, m in enumerate(matches):
        conf  = m.get("confidence",0) if isinstance(m,dict) else getattr(m,"confidence",0)
        mname = m.get("name","?")     if isinstance(m,dict) else getattr(m,"name","?")
        mloc  = m.get("last_seen_location","?") if isinstance(m,dict) else getattr(m,"last_seen_location","?")
        mage  = m.get("age","?")      if isinstance(m,dict) else getattr(m,"age","?")
        mphoto= m.get("photo_path","") if isinstance(m,dict) else getattr(m,"photo_path","")
        cc    = conf_color(conf)
        mi    = Table([[Paragraph(f"Match #{i+1} — {mname}",ParagraphStyle("mn",fontSize=10,textColor=cc,fontName="Helvetica-Bold"))],
            [Paragraph(f"Location: {mloc} | Age: {mage}",normal_s)],
            [Table([[""],[""]], colWidths=[int(conf*1.1),int((100-conf)*1.1)], rowHeights=[5,0])]],
            colWidths=[108*mm])
        mi.setStyle(TableStyle([("PADDING",(0,0),(-1,-1),4)]))
        cc_cell = Table([[Paragraph(f"{conf}%",ParagraphStyle("cp",fontSize=18,textColor=cc,fontName="Helvetica-Bold",alignment=TA_CENTER))],
            [Paragraph("MATCH",ParagraphStyle("cm",fontSize=7,textColor=GRAY,fontName="Helvetica",alignment=TA_CENTER))]],
            colWidths=[28*mm])
        card = Table([[photo_cell(mphoto,30*mm,36*mm,f"#{i+1}"),mi,cc_cell]], colWidths=[36*mm,112*mm,32*mm])
        card.setStyle(TableStyle([("BACKGROUND",(0,0),(-1,-1),CARD),("GRID",(0,0),(-1,-1),0.5,cc),("PADDING",(0,0),(-1,-1),6),("VALIGN",(0,0),(-1,-1),"MIDDLE")]))
        story.append(card); story.append(Spacer(1,3*mm))

    def bg(canv, doc):
        canv.saveState()
        canv.setFillColor(BG); canv.rect(0,0,A4[0],A4[1],fill=1,stroke=0)
        canv.setFillColor(PURPLE); canv.rect(0,A4[1]-6*mm,A4[0],6*mm,fill=1,stroke=0)
        canv.setFillColor(CARD);   canv.rect(0,0,A4[0],8*mm,fill=1,stroke=0)
        canv.setFillColor(GRAY); canv.setFont("Helvetica",7)
        canv.drawString(15*mm,3*mm,f"TraceAI Missing Finder | {now} | CONFIDENTIAL")
        canv.restoreState()

    doc.build(story, onFirstPage=bg, onLaterPages=bg)
    return output_path