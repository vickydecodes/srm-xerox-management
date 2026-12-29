from datetime import datetime
from io import BytesIO
from pathlib import Path
from typing import Any
from xml.sax.saxutils import escape as xml_escape

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Inches, Pt, RGBColor
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import Image, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


LOGO_PATH = Path(__file__).resolve().parents[4] / "frontend" / "public" / "final_logo.png"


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


def generate_document_pdf_bytes(doc_data: dict[str, Any], settings: dict[str, Any] | None = None) -> bytes:
    """
    Synchronous ReportLab PDF generator for Bills, Orders, and Settings preview.
    Must be called via fastapi.concurrency.run_in_threadpool from async routes.
    """
    cfg = settings or {}
    title = cfg.get("pdfTitle") or "SRM XEROX MANAGEMENT"
    subtitle = cfg.get("pdfSubtitle") or "SRM Institute of Science and Technology"
    college_email = cfg.get("srmCollegeEmail") or "srm.xerox@srmist.edu.in"
    footer_text = cfg.get("pdfFooterText") or "Thank you for your business."

    buf = BytesIO()
    pdf = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=16 * mm,
        rightMargin=16 * mm,
        topMargin=14 * mm,
        bottomMargin=14 * mm,
    )
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "DocTitle",
        parent=styles["Heading1"],
        fontSize=16,
        textColor=colors.HexColor("#1e40af"),
        alignment=1,
        spaceAfter=2,
    )
    sub_style = ParagraphStyle(
        "DocSub",
        parent=styles["Normal"],
        fontSize=9,
        textColor=colors.HexColor("#4b5563"),
        alignment=1,
        spaceAfter=10,
    )
    story: list[Any] = []

    if LOGO_PATH.exists():
        try:
            img = Image(str(LOGO_PATH), width=22 * mm, height=22 * mm)
            img.hAlign = "CENTER"
            story.append(img)
            story.append(Spacer(1, 4))
        except Exception:
            pass

    story.append(Paragraph(_esc(title), title_style))
    story.append(Paragraph(f"{_esc(subtitle)}<br/>Email: {_esc(college_email)}", sub_style))

    meta_rows = [
        ["Document Code", str(doc_data.get("code") or doc_data.get("_id") or "-"), "Date", _fmt_date(doc_data.get("createdAt"))],
        ["Status", str(doc_data.get("status") or "-"), "Payment / Type", str(doc_data.get("paymentMethod") or "-")],
        ["Branch", _resolve_label(doc_data.get("branch"), "Direct Walk-in"), "Department", _resolve_label(doc_data.get("department"), "Direct Walk-in")],
        ["Shop", _resolve_label(doc_data.get("shop"), "NOT ASSIGNED"), "Prepared By", _resolve_label(doc_data.get("createdBy"), "Not assigned")],
    ]
    meta_table = Table(meta_rows, colWidths=[32 * mm, 57 * mm, 32 * mm, 57 * mm])
    meta_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#f1f5f9")),
                ("BACKGROUND", (2, 0), (2, -1), colors.HexColor("#f1f5f9")),
                ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
                ("FONTNAME", (2, 0), (2, -1), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("LEFTPADDING", (0, 0), (-1, -1), 5),
                ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    story.append(meta_table)
    story.append(Spacer(1, 12))

    item_rows = [["#", "Item / Service", "Type", "Qty", "Rate", "Amount"]]
    items = doc_data.get("items") or []
    for idx, item in enumerate(items, start=1):
        qty = item.get("quantity") or 0
        price = float(item.get("price") or 0)
        line_total = float(item.get("total") if item.get("total") is not None else qty * price)
        item_rows.append(
            [
                str(idx),
                str(item.get("name") or "-"),
                str(item.get("type") or "-"),
                str(qty),
                _fmt_money(price),
                _fmt_money(line_total),
            ]
        )
    if not items:
        item_rows.append(["-", "No items", "-", "-", "-", "-"])

    items_table = Table(item_rows, colWidths=[10 * mm, 68 * mm, 32 * mm, 16 * mm, 26 * mm, 26 * mm])
    items_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e40af")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("ALIGN", (3, 0), (-1, -1), "RIGHT"),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    story.append(items_table)
    story.append(Spacer(1, 10))

    summary_rows = [
        ["Subtotal", _fmt_money(doc_data.get("subtotal"))],
        ["Discount", _fmt_money(doc_data.get("discount"))],
        ["Tax", _fmt_money(doc_data.get("tax"))],
        ["Total", _fmt_money(doc_data.get("total"))],
    ]
    sum_table = Table(summary_rows, colWidths=[35 * mm, 35 * mm], hAlign="RIGHT")
    sum_table.setStyle(
        TableStyle(
            [
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("ALIGN", (1, 0), (1, -1), "RIGHT"),
                ("FONTNAME", (0, -1), (-1, -1), "Helvetica-Bold"),
                ("BACKGROUND", (0, -1), (-1, -1), colors.HexColor("#eff6ff")),
                ("LINEABOVE", (0, -1), (-1, -1), 1, colors.HexColor("#1e40af")),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    story.append(sum_table)
    story.append(Spacer(1, 16))
    story.append(Paragraph(_esc(footer_text), sub_style))

    pdf.build(story)
    return buf.getvalue()


def generate_document_docx_bytes(doc_data: dict[str, Any], settings: dict[str, Any] | None = None) -> bytes:
    """
    Synchronous python-docx generator for Bills, Orders, and Settings preview.
    Must be called via fastapi.concurrency.run_in_threadpool from async routes.
    """
    cfg = settings or {}
    title = cfg.get("pdfTitle") or "SRM XEROX MANAGEMENT"
    subtitle = cfg.get("pdfSubtitle") or "SRM Institute of Science and Technology"
    college_email = cfg.get("srmCollegeEmail") or "srm.xerox@srmist.edu.in"
    footer_text = cfg.get("pdfFooterText") or "Thank you for your business."

    doc = Document()
    if LOGO_PATH.exists():
        try:
            p_logo = doc.add_paragraph()
            p_logo.alignment = WD_ALIGN_PARAGRAPH.CENTER
            p_logo.add_run().add_picture(str(LOGO_PATH), width=Inches(0.9))
        except Exception:
            pass

    p_title = doc.add_paragraph()
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r_title = p_title.add_run(title)
    r_title.bold = True
    r_title.font.size = Pt(16)
    r_title.font.color.rgb = RGBColor(0x1E, 0x40, 0xAF)

    p_sub = doc.add_paragraph()
    p_sub.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r_sub = p_sub.add_run(f"{subtitle}\nEmail: {college_email}")
    r_sub.font.size = Pt(9.5)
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
            if c_idx in (0, 2):
                for run in cell.paragraphs[0].runs:
                    run.bold = True

    doc.add_paragraph("")
    items = doc_data.get("items") or []
    t = doc.add_table(rows=1, cols=6)
    t.style = "Table Grid"
    headers = ["#", "Item / Service", "Type", "Qty", "Rate", "Amount"]
    for idx, h in enumerate(headers):
        cell = t.rows[0].cells[idx]
        cell.text = h
        for run in cell.paragraphs[0].runs:
            run.bold = True

    for idx, item in enumerate(items, start=1):
        row = t.add_row().cells
        qty = item.get("quantity") or 0
        price = float(item.get("price") or 0)
        line_total = float(item.get("total") if item.get("total") is not None else qty * price)
        row[0].text = str(idx)
        row[1].text = str(item.get("name") or "-")
        row[2].text = str(item.get("type") or "-")
        row[3].text = str(qty)
        row[4].text = _fmt_money(price)
        row[5].text = _fmt_money(line_total)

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
        if key == "total":
            r.bold = True
            r.font.size = Pt(12)

    p_foot = doc.add_paragraph()
    p_foot.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_foot.add_run(footer_text).italic = True

    buf = BytesIO()
    doc.save(buf)
    return buf.getvalue()


def generate_department_report_pdf_bytes(report: dict[str, Any], settings: dict[str, Any] | None = None) -> bytes:
    cfg = settings or {}
    dept = report.get("department") or {}
    summary = report.get("summary") or {}
    buf = BytesIO()
    pdf = SimpleDocTemplate(buf, pagesize=A4, leftMargin=14 * mm, rightMargin=14 * mm, topMargin=14 * mm, bottomMargin=14 * mm)
    styles = getSampleStyleSheet()
    story: list[Any] = [
        Paragraph(_esc(cfg.get("pdfTitle") or "SRM XEROX MANAGEMENT"), styles["Heading1"]),
        Paragraph(f"Department Bill Report — {_esc(dept.get('name', '-'))} ({_esc(dept.get('code', '-'))})", styles["Heading2"]),
        Paragraph(f"College Email: {_esc(cfg.get('srmCollegeEmail') or 'srm.xerox@srmist.edu.in')}", styles["Normal"]),
        Spacer(1, 8),
    ]
    sum_rows = [
        ["Total Bills", str(summary.get("totalBills", 0)), "Total Amount", _fmt_money(summary.get("totalAmount"))],
        ["Paid Bills", str(summary.get("paidBillsCount", 0)), "Paid Total", _fmt_money(summary.get("paidBillsTotal"))],
        ["Unpaid Bills", str(summary.get("unpaidBillsCount", 0)), "Unpaid Total", _fmt_money(summary.get("unpaidBillsTotal"))],
        ["Outstanding Credit", _fmt_money(dept.get("outstandingCredit")), "Credit Balance", _fmt_money(dept.get("creditBalance"))],
    ]
    st = Table(sum_rows, colWidths=[38 * mm, 45 * mm, 38 * mm, 45 * mm])
    st.setStyle(TableStyle([("GRID", (0, 0), (-1, -1), 0.5, colors.grey), ("FONTSIZE", (0, 0), (-1, -1), 8.5)]))
    story.append(st)
    story.append(Spacer(1, 12))

    bill_rows = [["Code", "Date", "Shop", "Method", "Status", "Total"]]
    for b in report.get("bills") or []:
        bill_rows.append(
            [
                str(b.get("code") or "-"),
                _fmt_date(b.get("createdAt")),
                str(b.get("shopName") or "-"),
                str(b.get("paymentMethod") or "-"),
                str(b.get("status") or "-"),
                _fmt_money(b.get("total")),
            ]
        )
    bt = Table(bill_rows, colWidths=[34 * mm, 38 * mm, 38 * mm, 22 * mm, 22 * mm, 28 * mm])
    bt.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e40af")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.grey),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
            ]
        )
    )
    story.append(bt)
    pdf.build(story)
    return buf.getvalue()


def generate_department_report_docx_bytes(report: dict[str, Any], settings: dict[str, Any] | None = None) -> bytes:
    cfg = settings or {}
    dept = report.get("department") or {}
    summary = report.get("summary") or {}
    doc = Document()
    doc.add_heading(cfg.get("pdfTitle") or "SRM XEROX MANAGEMENT", level=1)
    doc.add_heading(f"Department Bill Report — {dept.get('name', '-')} ({dept.get('code', '-')})", level=2)
    doc.add_paragraph(f"College Email: {cfg.get('srmCollegeEmail') or 'srm.xerox@srmist.edu.in'}")
    doc.add_paragraph(
        f"Total Bills: {summary.get('totalBills', 0)} | Total Amount: {_fmt_money(summary.get('totalAmount'))} | "
        f"Paid: {_fmt_money(summary.get('paidBillsTotal'))} | Unpaid: {_fmt_money(summary.get('unpaidBillsTotal'))}"
    )
    t = doc.add_table(rows=1, cols=6)
    t.style = "Table Grid"
    for idx, h in enumerate(["Code", "Date", "Shop", "Method", "Status", "Total"]):
        t.rows[0].cells[idx].text = h
    for b in report.get("bills") or []:
        row = t.add_row().cells
        row[0].text = str(b.get("code") or "-")
        row[1].text = _fmt_date(b.get("createdAt"))
        row[2].text = str(b.get("shopName") or "-")
        row[3].text = str(b.get("paymentMethod") or "-")
        row[4].text = str(b.get("status") or "-")
        row[5].text = _fmt_money(b.get("total"))
    buf = BytesIO()
    doc.save(buf)
    return buf.getvalue()
