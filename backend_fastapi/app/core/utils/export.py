from datetime import datetime
from io import BytesIO
from pathlib import Path
from typing import Any
from xml.sax.saxutils import escape as xml_escape

from docx import Document
from docx.enum.section import WD_ORIENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Inches, Mm, Pt, RGBColor
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, A5, landscape
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import HRFlowable, Image, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


LOGO_PATH = Path(__file__).resolve().parents[4] / "frontend" / "public" / "final_logo.png"

DEFAULT_TITLE = "THE REPROGRAPHICS CENTRE"
DEFAULT_SUBTITLE = "SRM Institute of Science and Technology"
DEFAULT_ADDRESS = "125, Angel Street, Thirumalai Nagar, Ramapuram, Chennai - 600 089"
DEFAULT_GSTIN = "33AALPS4307B7ZV"
DEFAULT_EMAIL = "srmxerox@srmist.edu.in"
DEFAULT_FOOTER = "Thank you for your business."


def _esc(val: Any) -> str:
    return xml_escape(str(val if val is not None else ""))


def _fmt_money(val: Any) -> str:
    try:
        return f"Rs. {float(val or 0):,.2f}"
    except (TypeError, ValueError):
        return "Rs. 0.00"


def _fmt_date(val: Any) -> str:
    if not val:
        return "-"
    if isinstance(val, datetime):
        return val.strftime("%d %b %Y, %I:%M %p")
    try:
        dt = datetime.fromisoformat(str(val).replace("Z", ""))
        return dt.strftime("%d %b %Y, %I:%M %p")
    except Exception:
        return str(val)


def _resolve_label(val: Any, fallback: str = "-") -> str:
    if isinstance(val, dict):
        name = val.get("name") or val.get("email") or ""
        code = val.get("code") or ""
        if name and code:
            return f"{name} ({code})"
        return name or fallback
    if isinstance(val, str) and val.strip():
        return val.strip()
    return fallback


def _resolve_title(cfg: dict[str, Any]) -> str:
    raw = (cfg.get("pdfTitle") or "").strip()
    if not raw or raw == "SRM Xerox & DTP Management":
        return DEFAULT_TITLE
    return raw


def _resolve_page_spec(cfg: dict[str, Any], item_count: int = 0) -> tuple[float, float, float, float, bool]:
    """Return (width_mm, height_mm, margin_mm, logo_mm, is_thermal)."""
    paper = str(cfg.get("pdfPaperSize") or "A5 Landscape").strip()
    raw_margin = cfg.get("pdfMargin")
    margin_pt = float(raw_margin) if raw_margin is not None else 30.0
    margin_mm = max(2.0, min(40.0, margin_pt * 0.352778))  # pt -> mm

    raw_logo = cfg.get("pdfLogoSize")
    logo_pt = float(raw_logo) if raw_logo is not None else 45.0
    logo_mm = max(6.0, min(45.0, logo_pt * 0.352778))

    if paper == "80mm":
        est_height = max(140.0, 115.0 + item_count * 10.0)
        return 80.0, est_height, min(margin_mm, 4.0), min(logo_mm, 14.0), True
    if paper == "110mm":
        est_height = max(160.0, 125.0 + item_count * 10.0)
        return 110.0, est_height, min(margin_mm, 5.0), min(logo_mm, 18.0), True
    if paper == "Custom":
        cw = max(40.0, float(cfg.get("pdfCustomWidth") or 80.0))
        ch = max(60.0, float(cfg.get("pdfCustomHeight") or 200.0))
        is_thermal = cw < 140.0
        return cw, ch, min(margin_mm, 5.0 if is_thermal else 25.0), min(logo_mm, 16.0 if is_thermal else 40.0), is_thermal
    if paper in ("A4", "A4 Portrait"):
        return 210.0, 297.0, margin_mm, logo_mm, False
    if paper == "A4 Landscape":
        return 297.0, 210.0, margin_mm, logo_mm, False
    if paper in ("A5", "A5 Portrait"):
        return 148.0, 210.0, margin_mm, logo_mm, False
    # Default: A5 Landscape
    return 210.0, 148.0, margin_mm, logo_mm, False


def generate_document_pdf_bytes(doc_data: dict[str, Any], settings: dict[str, Any] | None = None) -> bytes:
    """
    Synchronous ReportLab PDF generator for Bills, Orders, Thermal Receipts, and Settings preview.
    Must be called via fastapi.concurrency.run_in_threadpool from async routes.
    """
    cfg = settings or {}
    title = _resolve_title(cfg)
    subtitle = cfg.get("pdfSubtitle") or DEFAULT_SUBTITLE
    college_email = cfg.get("srmCollegeEmail") or DEFAULT_EMAIL
    footer_text = cfg.get("pdfFooterText") or DEFAULT_FOOTER
    items = doc_data.get("items") or []

    w_mm, h_mm, m_mm, logo_mm, is_thermal = _resolve_page_spec(cfg, len(items))
    usable_w = max(30.0, w_mm - 2 * m_mm) * mm

    buf = BytesIO()
    pdf = SimpleDocTemplate(
        buf,
        pagesize=(w_mm * mm, h_mm * mm),
        leftMargin=m_mm * mm,
        rightMargin=m_mm * mm,
        topMargin=m_mm * mm,
        bottomMargin=m_mm * mm,
    )
    styles = getSampleStyleSheet()
    story: list[Any] = []

    if is_thermal:
        t_title = ParagraphStyle("ThermalTitle", parent=styles["Normal"], fontSize=10, leading=12, alignment=1, fontName="Helvetica-Bold")
        t_sub = ParagraphStyle("ThermalSub", parent=styles["Normal"], fontSize=7, leading=9, alignment=1, textColor=colors.HexColor("#374151"))
        t_cell = ParagraphStyle("ThermalCell", parent=styles["Normal"], fontSize=6.8, leading=8.5)
        t_cell_r = ParagraphStyle("ThermalCellR", parent=t_cell, alignment=2)

        if LOGO_PATH.exists():
            try:
                img = Image(str(LOGO_PATH), width=logo_mm * mm, height=logo_mm * mm)
                img.hAlign = "CENTER"
                story.append(img)
                story.append(Spacer(1, 2))
            except Exception:
                pass

        story.append(Paragraph(_esc(title), t_title))
        story.append(Paragraph(f"{_esc(DEFAULT_ADDRESS)}<br/>GSTIN: {_esc(DEFAULT_GSTIN)}<br/>{_esc(college_email)}", t_sub))
        story.append(Spacer(1, 3))
        story.append(HRFlowable(width="100%", thickness=0.5, color=colors.black, dash=(2, 2)))
        story.append(Spacer(1, 3))

        meta_lines = (
            f"<b>Code:</b> {_esc(doc_data.get('code') or doc_data.get('_id') or '-')}<br/>"
            f"<b>Date:</b> {_esc(_fmt_date(doc_data.get('createdAt')))}<br/>"
            f"<b>Status:</b> {_esc(doc_data.get('status') or '-')} | <b>Mode:</b> {_esc(doc_data.get('paymentMethod') or '-')}<br/>"
            f"<b>Dept:</b> {_esc(_resolve_label(doc_data.get('department'), 'Direct Walk-in'))}<br/>"
            f"<b>Shop:</b> {_esc(_resolve_label(doc_data.get('shop'), 'NOT ASSIGNED'))}"
        )
        story.append(Paragraph(meta_lines, t_cell))
        story.append(Spacer(1, 3))
        story.append(HRFlowable(width="100%", thickness=0.5, color=colors.black, dash=(2, 2)))
        story.append(Spacer(1, 2))

        t_rows: list[list[Any]] = [[
            Paragraph("<b>Item</b>", t_cell),
            Paragraph("<b>Qty</b>", t_cell_r),
            Paragraph("<b>Amt</b>", t_cell_r),
        ]]
        for item in items:
            qty = item.get("quantity") or 0
            price = float(item.get("price") or 0)
            line_total = float(item.get("total") if item.get("total") is not None else qty * price)
            t_rows.append([
                Paragraph(_esc(item.get("name") or "-"), t_cell),
                Paragraph(_esc(qty), t_cell_r),
                Paragraph(_esc(f"{line_total:,.2f}"), t_cell_r),
            ])
        if not items:
            t_rows.append([Paragraph("No items", t_cell), "", ""])

        it_tbl = Table(t_rows, colWidths=[usable_w * 0.56, usable_w * 0.16, usable_w * 0.28])
        it_tbl.setStyle(TableStyle([
            ("LINEBELOW", (0, 0), (-1, 0), 0.5, colors.black),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("LEFTPADDING", (0, 0), (-1, -1), 1),
            ("RIGHTPADDING", (0, 0), (-1, -1), 1),
            ("TOPPADDING", (0, 0), (-1, -1), 2),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
        ]))
        story.append(it_tbl)
        story.append(Spacer(1, 3))
        story.append(HRFlowable(width="100%", thickness=0.5, color=colors.black, dash=(2, 2)))
        story.append(Spacer(1, 2))

        totals_rows = [["Subtotal", _fmt_money(doc_data.get("subtotal"))]]
        if float(doc_data.get("discount") or 0) > 0:
            totals_rows.append(["Discount", f"-{_fmt_money(doc_data.get('discount'))}"])
        if float(doc_data.get("tax") or 0) > 0:
            totals_rows.append(["Tax", f"+{_fmt_money(doc_data.get('tax'))}"])
        totals_rows.append(["TOTAL", _fmt_money(doc_data.get("total"))])
        sum_tbl = Table(totals_rows, colWidths=[usable_w * 0.5, usable_w * 0.5])
        sum_tbl.setStyle(TableStyle([
            ("FONTSIZE", (0, 0), (-1, -1), 7.5),
            ("ALIGN", (1, 0), (1, -1), "RIGHT"),
            ("FONTNAME", (0, -1), (-1, -1), "Helvetica-Bold"),
            ("LINEABOVE", (0, -1), (-1, -1), 0.6, colors.black),
            ("LEFTPADDING", (0, 0), (-1, -1), 1),
            ("RIGHTPADDING", (0, 0), (-1, -1), 1),
            ("TOPPADDING", (0, 0), (-1, -1), 1.5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 1.5),
        ]))
        story.append(sum_tbl)
        story.append(Spacer(1, 5))
        story.append(Paragraph(_esc(footer_text), t_sub))
        pdf.build(story)
        return buf.getvalue()

    # Standard Invoice Layout (A4 / A5 / Wide Custom)
    title_style = ParagraphStyle(
        "DocTitle",
        parent=styles["Heading1"],
        fontSize=15,
        textColor=colors.HexColor("#1e40af"),
        alignment=1,
        spaceAfter=2,
    )
    sub_style = ParagraphStyle(
        "DocSub",
        parent=styles["Normal"],
        fontSize=8.5,
        leading=11,
        textColor=colors.HexColor("#4b5563"),
        alignment=1,
        spaceAfter=8,
    )
    cell_style = ParagraphStyle("InvCell", parent=styles["Normal"], fontSize=8, leading=10)
    cell_bold = ParagraphStyle("InvCellB", parent=cell_style, fontName="Helvetica-Bold")

    if LOGO_PATH.exists():
        try:
            img = Image(str(LOGO_PATH), width=logo_mm * mm, height=logo_mm * mm)
            img.hAlign = "CENTER"
            story.append(img)
            story.append(Spacer(1, 4))
        except Exception:
            pass

    story.append(Paragraph(_esc(title), title_style))
    story.append(
        Paragraph(
            f"{_esc(subtitle)}<br/>{_esc(DEFAULT_ADDRESS)} | GSTIN: {_esc(DEFAULT_GSTIN)}<br/>Email: {_esc(college_email)}",
            sub_style,
        )
    )

    meta_rows = [
        [Paragraph("Document Code", cell_bold), Paragraph(_esc(doc_data.get("code") or doc_data.get("_id") or "-"), cell_style),
         Paragraph("Date", cell_bold), Paragraph(_esc(_fmt_date(doc_data.get("createdAt"))), cell_style)],
        [Paragraph("Status", cell_bold), Paragraph(_esc(doc_data.get("status") or "-"), cell_style),
         Paragraph("Payment / Type", cell_bold), Paragraph(_esc(doc_data.get("paymentMethod") or "-"), cell_style)],
        [Paragraph("Branch", cell_bold), Paragraph(_esc(_resolve_label(doc_data.get("branch"), "Direct Walk-in")), cell_style),
         Paragraph("Department", cell_bold), Paragraph(_esc(_resolve_label(doc_data.get("department"), "Direct Walk-in")), cell_style)],
        [Paragraph("Shop", cell_bold), Paragraph(_esc(_resolve_label(doc_data.get("shop"), "NOT ASSIGNED")), cell_style),
         Paragraph("Prepared By", cell_bold), Paragraph(_esc(_resolve_label(doc_data.get("createdBy"), "Not assigned")), cell_style)],
    ]
    meta_table = Table(meta_rows, colWidths=[usable_w * 0.17, usable_w * 0.33, usable_w * 0.17, usable_w * 0.33])
    meta_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#f1f5f9")),
                ("BACKGROUND", (2, 0), (2, -1), colors.HexColor("#f1f5f9")),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 5),
                ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                ("TOPPADDING", (0, 0), (-1, -1), 3.5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 3.5),
            ]
        )
    )
    story.append(meta_table)
    story.append(Spacer(1, 10))

    item_rows: list[list[Any]] = [["#", "Item / Service", "Type", "Qty", "Rate", "Amount"]]
    for idx, item in enumerate(items, start=1):
        qty = item.get("quantity") or 0
        price = float(item.get("price") or 0)
        line_total = float(item.get("total") if item.get("total") is not None else qty * price)
        item_rows.append(
            [
                str(idx),
                Paragraph(_esc(item.get("name") or "-"), cell_style),
                _esc(item.get("type") or "-"),
                str(qty),
                _fmt_money(price),
                _fmt_money(line_total),
            ]
        )
    if not items:
        item_rows.append(["-", "No items", "-", "-", "-", "-"])

    items_table = Table(
        item_rows,
        colWidths=[usable_w * 0.06, usable_w * 0.38, usable_w * 0.17, usable_w * 0.09, usable_w * 0.15, usable_w * 0.15],
    )
    items_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e40af")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("ALIGN", (3, 0), (-1, -1), "RIGHT"),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    story.append(items_table)
    story.append(Spacer(1, 8))

    summary_rows = [
        ["Subtotal", _fmt_money(doc_data.get("subtotal"))],
        ["Discount", _fmt_money(doc_data.get("discount"))],
        ["Tax", _fmt_money(doc_data.get("tax"))],
        ["Total", _fmt_money(doc_data.get("total"))],
    ]
    sum_w = min(usable_w * 0.42, 80 * mm)
    sum_table = Table(summary_rows, colWidths=[sum_w * 0.48, sum_w * 0.52], hAlign="RIGHT")
    sum_table.setStyle(
        TableStyle(
            [
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("ALIGN", (1, 0), (1, -1), "RIGHT"),
                ("FONTNAME", (0, -1), (-1, -1), "Helvetica-Bold"),
                ("BACKGROUND", (0, -1), (-1, -1), colors.HexColor("#eff6ff")),
                ("LINEABOVE", (0, -1), (-1, -1), 1, colors.HexColor("#1e40af")),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
                ("TOPPADDING", (0, 0), (-1, -1), 3.5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 3.5),
            ]
        )
    )
    story.append(sum_table)
    story.append(Spacer(1, 12))
    story.append(Paragraph(_esc(footer_text), sub_style))

    pdf.build(story)
    return buf.getvalue()


def generate_document_docx_bytes(doc_data: dict[str, Any], settings: dict[str, Any] | None = None) -> bytes:
    """
    Synchronous python-docx generator for Bills, Orders, and Settings preview.
    Must be called via fastapi.concurrency.run_in_threadpool from async routes.
    """
    cfg = settings or {}
    title = _resolve_title(cfg)
    subtitle = cfg.get("pdfSubtitle") or DEFAULT_SUBTITLE
    college_email = cfg.get("srmCollegeEmail") or DEFAULT_EMAIL
    footer_text = cfg.get("pdfFooterText") or DEFAULT_FOOTER
    items = doc_data.get("items") or []

    w_mm, h_mm, m_mm, logo_mm, is_thermal = _resolve_page_spec(cfg, len(items))

    doc = Document()
    section = doc.sections[0]
    section.page_width = Mm(w_mm)
    section.page_height = Mm(h_mm)
    if w_mm > h_mm:
        section.orientation = WD_ORIENT.LANDSCAPE
    section.left_margin = Mm(m_mm)
    section.right_margin = Mm(m_mm)
    section.top_margin = Mm(m_mm)
    section.bottom_margin = Mm(m_mm)

    if LOGO_PATH.exists():
        try:
            p_logo = doc.add_paragraph()
            p_logo.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p_logo.add_run().add_picture(str(LOGO_PATH), width=Mm(logo_mm))
        except Exception:
            pass

    p_title = doc.add_paragraph()
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r_title = p_title.add_run(title)
    r_title.bold = True
    r_title.font.size = Pt(11 if is_thermal else 15)
    r_title.font.color.rgb = RGBColor(0x1E, 0x40, 0xAF)

    p_sub = doc.add_paragraph()
    p_sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r_sub = p_sub.add_run(f"{subtitle}\n{DEFAULT_ADDRESS} | GSTIN: {DEFAULT_GSTIN}\nEmail: {college_email}")
    r_sub.font.size = Pt(7.5 if is_thermal else 9)
    r_sub.font.color.rgb = RGBColor(0x4B, 0x55, 0x63)

    meta = doc.add_table(rows=4, cols=4)
    meta.style = "Table Grid"
    meta_data = [
        ("Code", str(doc_data.get("code") or doc_data.get("_id") or "-"), "Date", _fmt_date(doc_data.get("createdAt"))),
        ("Status", str(doc_data.get("status") or "-"), "Payment / Type", str(doc_data.get("paymentMethod") or "-")),
        ("Branch", _resolve_label(doc_data.get("branch"), "Direct Walk-in"), "Department", _resolve_label(doc_data.get("department"), "Direct Walk-in")),
        ("Shop", _resolve_label(doc_data.get("shop"), "NOT ASSIGNED"), "Prepared By", _resolve_label(doc_data.get("createdBy"), "Not assigned")),
    ]
    for r_idx, row_vals in enumerate(meta_data):
        for c_idx, val in enumerate(row_vals):
            cell = meta.cell(r_idx, c_idx)
            cell.text = val
            for run in cell.paragraphs[0].runs:
                run.font.size = Pt(7.5 if is_thermal else 8.5)
                if c_idx in (0, 2):
                    run.bold = True

    doc.add_paragraph("")
    t = doc.add_table(rows=1, cols=6)
    t.style = "Table Grid"
    headers = ["#", "Item / Service", "Type", "Qty", "Rate", "Amount"]
    for idx, h in enumerate(headers):
        cell = t.rows[0].cells[idx]
        cell.text = h
        for run in cell.paragraphs[0].runs:
            run.bold = True
            run.font.size = Pt(7.5 if is_thermal else 8.5)

    for idx, item in enumerate(items, start=1):
        row = t.add_row().cells
        qty = item.get("quantity") or 0
        price = float(item.get("price") or 0)
        line_total = float(item.get("total") if item.get("total") is not None else qty * price)
        vals = [str(idx), str(item.get("name") or "-"), str(item.get("type") or "-"), str(qty), _fmt_money(price), _fmt_money(line_total)]
        for c_idx, val in enumerate(vals):
            row[c_idx].text = val
            for run in row[c_idx].paragraphs[0].runs:
                run.font.size = Pt(7.5 if is_thermal else 8.5)

    doc.add_paragraph("")
    for label, key in (
        ("Subtotal", "subtotal"),
        ("Discount", "discount"),
        ("Tax", "tax"),
        ("Total", "total"),
    ):
        p = doc.add_paragraph()
        p.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        r = p.add_run(f"{label}: {_fmt_money(doc_data.get(key))}")
        r.font.size = Pt(9 if is_thermal else 10)
        if key == "total":
            r.bold = True
            r.font.size = Pt(10.5 if is_thermal else 12)

    p_foot = doc.add_paragraph()
    p_foot.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_foot.add_run(footer_text).italic = True

    buf = BytesIO()
    doc.save(buf)
    return buf.getvalue()


def generate_department_report_pdf_bytes(report: dict[str, Any], settings: dict[str, Any] | None = None) -> bytes:
    """Executive A4 Landscape Department Bill Report PDF with Summary, Shop Breakdown, Item Breakdown, and Bill Register."""
    cfg = settings or {}
    dept = report.get("department") or {}
    summary = report.get("summary") or {}
    shop_breakdown = report.get("shopBreakdown") or []
    item_breakdown = report.get("itemBreakdown") or []
    bills = report.get("bills") or []

    buf = BytesIO()
    pdf = SimpleDocTemplate(
        buf,
        pagesize=landscape(A4),
        leftMargin=12 * mm,
        rightMargin=12 * mm,
        topMargin=12 * mm,
        bottomMargin=12 * mm,
    )
    usable_w = (297 - 24) * mm
    styles = getSampleStyleSheet()
    cell = ParagraphStyle("RepCell", parent=styles["Normal"], fontSize=7.5, leading=9.5)
    h_sec = ParagraphStyle("RepSec", parent=styles["Heading3"], fontSize=10, textColor=colors.HexColor("#1e40af"), spaceBefore=10, spaceAfter=4)

    story: list[Any] = []
    if LOGO_PATH.exists():
        try:
            img = Image(str(LOGO_PATH), width=18 * mm, height=18 * mm)
            img.hAlign = "CENTER"
            story.append(img)
            story.append(Spacer(1, 3))
        except Exception:
            pass

    story.append(Paragraph(_esc(_resolve_title(cfg)), styles["Heading1"]))
    story.append(Paragraph(f"Department Bill Report — {_esc(dept.get('name', '-'))} ({_esc(dept.get('code', '-'))})", styles["Heading2"]))
    branch_label = _resolve_label(dept.get("branch"), "-")
    story.append(
        Paragraph(
            f"{_esc(DEFAULT_ADDRESS)} | GSTIN: {_esc(DEFAULT_GSTIN)} | Email: {_esc(cfg.get('srmCollegeEmail') or DEFAULT_EMAIL)}<br/>"
            f"Branch: {_esc(branch_label)} | Generated: {_esc(datetime.now().strftime('%d %b %Y, %I:%M %p'))}",
            styles["Normal"],
        )
    )
    story.append(Spacer(1, 8))

    # Summary KPI table
    sum_rows = [
        ["Total Bills", str(summary.get("totalBills", 0)), "Total Amount", _fmt_money(summary.get("totalAmount")),
         "Total Items", str(summary.get("totalItemsCount", 0))],
        ["Paid Bills", str(summary.get("paidBillsCount", 0)), "Paid Total", _fmt_money(summary.get("paidBillsTotal")),
         "Outstanding Credit", _fmt_money(dept.get("outstandingCredit"))],
        ["Unpaid Bills", str(summary.get("unpaidBillsCount", 0)), "Unpaid Total", _fmt_money(summary.get("unpaidBillsTotal")),
         "Credit Balance", _fmt_money(dept.get("creditBalance"))],
    ]
    st = Table(sum_rows, colWidths=[usable_w * 0.14, usable_w * 0.18, usable_w * 0.15, usable_w * 0.20, usable_w * 0.16, usable_w * 0.17])
    st.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#f1f5f9")),
        ("BACKGROUND", (2, 0), (2, -1), colors.HexColor("#f1f5f9")),
        ("BACKGROUND", (4, 0), (4, -1), colors.HexColor("#f1f5f9")),
        ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
        ("FONTNAME", (2, 0), (2, -1), "Helvetica-Bold"),
        ("FONTNAME", (4, 0), (4, -1), "Helvetica-Bold"),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
        ("FONTSIZE", (0, 0), (-1, -1), 8),
        ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
    ]))
    story.append(st)

    # Section 1: Shop Breakdown
    if shop_breakdown:
        story.append(Paragraph("Section 1: Shop Breakdown", h_sec))
        sb_rows: list[list[Any]] = [["Shop", "Bills", "Total Amount", "Paid", "Unpaid"]]
        for s in shop_breakdown:
            sb_rows.append([
                Paragraph(_esc(s.get("shopName") or s.get("name") or "-"), cell),
                str(s.get("billsCount", s.get("billCount", 0))),
                _fmt_money(s.get("totalAmount", s.get("total", 0))),
                _fmt_money(s.get("paidAmount", 0)),
                _fmt_money(s.get("unpaidAmount", 0)),
            ])
        sbt = Table(sb_rows, colWidths=[usable_w * 0.36, usable_w * 0.12, usable_w * 0.18, usable_w * 0.17, usable_w * 0.17])
        sbt.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e40af")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("ALIGN", (1, 0), (-1, -1), "RIGHT"),
            ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
        ]))
        story.append(sbt)

    # Section 2: Aggregate Item Breakdown
    if item_breakdown:
        story.append(Paragraph("Section 2: Aggregate Item Breakdown", h_sec))
        ib_rows: list[list[Any]] = [["Item / Service", "Type", "Quantity", "Total Amount"]]
        for it in item_breakdown:
            ib_rows.append([
                Paragraph(_esc(it.get("name") or "-"), cell),
                _esc(it.get("type") or "-"),
                str(it.get("quantity", 0)),
                _fmt_money(it.get("total", it.get("totalAmount", 0))),
            ])
        ibt = Table(ib_rows, colWidths=[usable_w * 0.46, usable_w * 0.20, usable_w * 0.14, usable_w * 0.20])
        ibt.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e40af")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("ALIGN", (2, 0), (-1, -1), "RIGHT"),
            ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
        ]))
        story.append(ibt)

    # Section 3: Bill Register
    story.append(Paragraph("Section 3: Bill Register", h_sec))
    bill_rows: list[list[Any]] = [["Code", "Date", "Shop", "Items", "Method", "Status", "Total"]]
    for b in bills:
        bill_rows.append([
            _esc(b.get("code") or "-"),
            _fmt_date(b.get("createdAt")),
            Paragraph(_esc(b.get("shopName") or "-"), cell),
            str(b.get("itemsCount", len(b.get("items") or []))),
            _esc(b.get("paymentMethod") or "-"),
            _esc(b.get("status") or "-"),
            _fmt_money(b.get("total")),
        ])
    if not bills:
        bill_rows.append(["-", "-", "No bills found", "-", "-", "-", "-"])

    bt = Table(
        bill_rows,
        colWidths=[usable_w * 0.16, usable_w * 0.18, usable_w * 0.22, usable_w * 0.07, usable_w * 0.11, usable_w * 0.11, usable_w * 0.15],
    )
    bt.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e40af")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("ALIGN", (3, 0), (3, -1), "RIGHT"),
        ("ALIGN", (6, 0), (6, -1), "RIGHT"),
        ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
        ("FONTSIZE", (0, 0), (-1, -1), 7.8),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
    ]))
    story.append(bt)
    pdf.build(story)
    return buf.getvalue()


def generate_department_report_docx_bytes(report: dict[str, Any], settings: dict[str, Any] | None = None) -> bytes:
    """Executive A4 Landscape Department Bill Report DOCX with Summary, Shop Breakdown, Item Breakdown, and Bill Register."""
    cfg = settings or {}
    dept = report.get("department") or {}
    summary = report.get("summary") or {}
    shop_breakdown = report.get("shopBreakdown") or []
    item_breakdown = report.get("itemBreakdown") or []
    bills = report.get("bills") or []

    doc = Document()
    sec = doc.sections[0]
    sec.orientation = WD_ORIENT.LANDSCAPE
    sec.page_width = Mm(297)
    sec.page_height = Mm(210)
    sec.left_margin = Mm(12)
    sec.right_margin = Mm(12)
    sec.top_margin = Mm(12)
    sec.bottom_margin = Mm(12)

    if LOGO_PATH.exists():
        try:
            p_logo = doc.add_paragraph()
            p_logo.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p_logo.add_run().add_picture(str(LOGO_PATH), width=Inches(0.75))
        except Exception:
            pass

    doc.add_heading(_resolve_title(cfg), level=1)
    doc.add_heading(f"Department Bill Report — {dept.get('name', '-')} ({dept.get('code', '-')})", level=2)
    doc.add_paragraph(
        f"{DEFAULT_ADDRESS} | GSTIN: {DEFAULT_GSTIN} | Email: {cfg.get('srmCollegeEmail') or DEFAULT_EMAIL}\n"
        f"Branch: {_resolve_label(dept.get('branch'), '-')} | Generated: {datetime.now().strftime('%d %b %Y, %I:%M %p')}"
    )
    doc.add_paragraph(
        f"Total Bills: {summary.get('totalBills', 0)} | Total Items: {summary.get('totalItemsCount', 0)} | "
        f"Total Amount: {_fmt_money(summary.get('totalAmount'))} | Paid: {_fmt_money(summary.get('paidBillsTotal'))} | "
        f"Unpaid: {_fmt_money(summary.get('unpaidBillsTotal'))}\n"
        f"Outstanding Credit: {_fmt_money(dept.get('outstandingCredit'))} | Credit Balance: {_fmt_money(dept.get('creditBalance'))}"
    )

    if shop_breakdown:
        doc.add_heading("Section 1: Shop Breakdown", level=3)
        st = doc.add_table(rows=1, cols=5)
        st.style = "Table Grid"
        for idx, h in enumerate(["Shop", "Bills", "Total Amount", "Paid", "Unpaid"]):
            st.rows[0].cells[idx].text = h
        for s in shop_breakdown:
            row = st.add_row().cells
            row[0].text = str(s.get("shopName") or s.get("name") or "-")
            row[1].text = str(s.get("billsCount", s.get("billCount", 0)))
            row[2].text = _fmt_money(s.get("totalAmount", s.get("total", 0)))
            row[3].text = _fmt_money(s.get("paidAmount", 0))
            row[4].text = _fmt_money(s.get("unpaidAmount", 0))

    if item_breakdown:
        doc.add_heading("Section 2: Aggregate Item Breakdown", level=3)
        it_tbl = doc.add_table(rows=1, cols=4)
        it_tbl.style = "Table Grid"
        for idx, h in enumerate(["Item / Service", "Type", "Quantity", "Total Amount"]):
            it_tbl.rows[0].cells[idx].text = h
        for it in item_breakdown:
            row = it_tbl.add_row().cells
            row[0].text = str(it.get("name") or "-")
            row[1].text = str(it.get("type") or "-")
            row[2].text = str(it.get("quantity", 0))
            row[3].text = _fmt_money(it.get("total", it.get("totalAmount", 0)))

    doc.add_heading("Section 3: Bill Register", level=3)
    t = doc.add_table(rows=1, cols=7)
    t.style = "Table Grid"
    for idx, h in enumerate(["Code", "Date", "Shop", "Items", "Method", "Status", "Total"]):
        t.rows[0].cells[idx].text = h
    for b in bills:
        row = t.add_row().cells
        row[0].text = str(b.get("code") or "-")
        row[1].text = _fmt_date(b.get("createdAt"))
        row[2].text = str(b.get("shopName") or "-")
        row[3].text = str(b.get("itemsCount", len(b.get("items") or [])))
        row[4].text = str(b.get("paymentMethod") or "-")
        row[5].text = str(b.get("status") or "-")
        row[6].text = _fmt_money(b.get("total"))

    buf = BytesIO()
    doc.save(buf)
    return buf.getvalue()
