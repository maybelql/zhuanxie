import io
import logging
from datetime import datetime
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

from app.schemas import ReviewResult, Annotation

logger = logging.getLogger(__name__)


def _register_fonts():
    """注册中文字体"""
    try:
        pdfmetrics.registerFont(TTFont("SimSun", "simsun.ttc"))
        pdfmetrics.registerFont(TTFont("SimHei", "simhei.ttf"))
    except Exception:
        logger.warning("Chinese fonts not found, using default fonts")


def generate_review_pdf(
    project_title: str,
    draft_version: int,
    review_result: ReviewResult,
    draft_content: str,
) -> bytes:
    """生成审查报告PDF"""
    _register_fonts()

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=2 * cm,
        leftMargin=2 * cm,
        topMargin=2 * cm,
        bottomMargin=2 * cm,
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "CustomTitle",
        parent=styles["Heading1"],
        fontSize=20,
        textColor=colors.HexColor("#1a365d"),
        spaceAfter=20,
    )
    heading_style = ParagraphStyle(
        "CustomHeading",
        parent=styles["Heading2"],
        fontSize=14,
        textColor=colors.HexColor("#2c5282"),
        spaceAfter=10,
    )
    body_style = ParagraphStyle(
        "CustomBody",
        parent=styles["BodyText"],
        fontSize=10,
        leading=16,
    )

    story = []

    # 标题
    story.append(Paragraph("专利合规审查报告", title_style))
    story.append(Spacer(1, 0.5 * cm))

    # 基本信息
    story.append(Paragraph("一、基本信息", heading_style))
    info_data = [
        ["项目名称", project_title],
        ["草稿版本", f"v{draft_version}"],
        ["审查时间", datetime.now().strftime("%Y-%m-%d %H:%M:%S")],
        ["合规得分", f"{review_result.compliance_score}/100"],
    ]
    if review_result.previous_score is not None:
        info_data.append(["上次得分", f"{review_result.previous_score}/100"])

    info_table = Table(info_data, colWidths=[4 * cm, 10 * cm])
    info_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#e2e8f0")),
        ("TEXTCOLOR", (0, 0), (-1, -1), colors.black),
        ("ALIGN", (0, 0), (0, -1), "CENTER"),
        ("ALIGN", (1, 0), (1, -1), "LEFT"),
        ("FONTNAME", (0, 0), (-1, -1), "Helvetica"),
        ("FONTSIZE", (0, 0), (-1, -1), 10),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("LEFTPADDING", (0, 0), (-1, -1), 8),
        ("RIGHTPADDING", (0, 0), (-1, -1), 8),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))
    story.append(info_table)
    story.append(Spacer(1, 1 * cm))

    # 批注汇总
    story.append(Paragraph("二、批注汇总", heading_style))
    story.append(Paragraph(f"本次审查共发现 {len(review_result.annotations)} 条批注。", body_style))
    story.append(Spacer(1, 0.5 * cm))

    for i, anno in enumerate(review_result.annotations, 1):
        risk_color = {
            "High Risk": colors.red,
            "Medium Risk": colors.orange,
            "Low Risk": colors.blue,
            "Suggestion": colors.green,
        }.get(anno.type, colors.black)

        story.append(Paragraph(f"批注 {i}: [{anno.type}] {anno.dimension}", heading_style))

        anno_data = [
            ["原文片段", anno.content_snippet],
            ["违规说明", anno.violation],
            ["法条引用", anno.legal_reference],
            ["修改建议", anno.suggestion],
        ]
        if anno.matched_case:
            anno_data.append(["相似案例", anno.matched_case])

        anno_table = Table(anno_data, colWidths=[3 * cm, 11 * cm])
        anno_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#f7fafc")),
            ("TEXTCOLOR", (0, 0), (-1, -1), colors.black),
            ("ALIGN", (0, 0), (0, -1), "CENTER"),
            ("ALIGN", (1, 0), (1, -1), "LEFT"),
            ("FONTNAME", (0, 0), (-1, -1), "Helvetica"),
            ("FONTSIZE", (0, 0), (-1, -1), 9),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.lightgrey),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("LEFTPADDING", (0, 0), (-1, -1), 6),
            ("RIGHTPADDING", (0, 0), (-1, -1), 6),
            ("TOPPADDING", (0, 0), (-1, -1), 4),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ]))
        story.append(anno_table)
        story.append(Spacer(1, 0.5 * cm))

    # 趋势数据
    if review_result.trend_data and review_result.trend_data.get("version_history"):
        story.append(PageBreak())
        story.append(Paragraph("三、审查历史趋势", heading_style))
        trend = review_result.trend_data["version_history"]
        trend_data = [["版本", "得分", "日期"]]
        for item in trend:
            trend_data.append([str(item["version"]), str(item["score"]), item["date"]])

        trend_table = Table(trend_data, colWidths=[4 * cm, 4 * cm, 6 * cm])
        trend_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#2c5282")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.whitesmoke),
            ("ALIGN", (0, 0), (-1, -1), "CENTER"),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, 0), 10),
            ("BOTTOMPADDING", (0, 0), (-1, 0), 8),
            ("BACKGROUND", (0, 1), (-1, -1), colors.HexColor("#f7fafc")),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("LEFTPADDING", (0, 0), (-1, -1), 6),
            ("TOPPADDING", (0, 0), (-1, -1), 4),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ]))
        story.append(trend_table)

    doc.build(story)
    pdf_bytes = buffer.getvalue()
    buffer.close()
    return pdf_bytes
