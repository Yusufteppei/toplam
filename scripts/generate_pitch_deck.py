#!/usr/bin/env python3
"""Generate the Toplam pitch deck as a polished PowerPoint file."""

from __future__ import annotations

from pathlib import Path

from PIL import Image
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_CONNECTOR, MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt

ROOT = Path(__file__).resolve().parent.parent
CAP = ROOT / "deliverables" / "captures"
OUT = ROOT / "deliverables" / "pitch-deck" / "toplam-pitch-deck.pptx"

GREEN = RGBColor(0x08, 0x2D, 0x23)
GREEN_2 = RGBColor(0x0B, 0x3D, 0x2E)
GREEN_3 = RGBColor(0x17, 0x6B, 0x4C)
MINT = RGBColor(0x72, 0xC7, 0x9E)
MINT_SOFT = RGBColor(0xDC, 0xEE, 0xE6)
CLAY = RGBColor(0xE2, 0xA0, 0x70)
CLAY_SOFT = RGBColor(0xF7, 0xE3, 0xD4)
CREAM = RGBColor(0xF7, 0xF4, 0xEC)
CREAM_DEEP = RGBColor(0xEF, 0xEA, 0xDF)
PAPER = RGBColor(0xFF, 0xFD, 0xF8)
INK = RGBColor(0x18, 0x31, 0x28)
INK_SOFT = RGBColor(0x4A, 0x62, 0x58)
MUTED = RGBColor(0x70, 0x81, 0x79)
LINE = RGBColor(0xE3, 0xDF, 0xD4)
RED = RGBColor(0xB3, 0x4A, 0x3E)
RED_SOFT = RGBColor(0xFA, 0xE9, 0xE6)
BLUE = RGBColor(0x60, 0x78, 0x96)
BLUE_SOFT = RGBColor(0xE8, 0xED, 0xF5)
AMBER = RGBColor(0x94, 0x67, 0x14)
AMBER_SOFT = RGBColor(0xFB, 0xF1, 0xDB)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
WHITE_SOFT = RGBColor(0xF5, 0xF2, 0xEA)

SERIF = "Georgia"
SANS = "Arial"

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
BLANK = prs.slide_layouts[6]
SW = 13.333
SH = 7.5


def rgb_mix(color: RGBColor, alpha: float, base: RGBColor = WHITE) -> RGBColor:
    return RGBColor(
        int(color[0] * alpha + base[0] * (1 - alpha)),
        int(color[1] * alpha + base[1] * (1 - alpha)),
        int(color[2] * alpha + base[2] * (1 - alpha)),
    )


def add_bg(slide, color: RGBColor) -> None:
    shape = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(SW), Inches(SH))
    shape.fill.solid()
    shape.fill.fore_color.rgb = color
    shape.line.fill.background()


def add_rect(
    slide,
    x: float,
    y: float,
    w: float,
    h: float,
    *,
    fill: RGBColor,
    line: RGBColor | None = None,
    radius: bool = True,
    line_width: float = 0.8,
):
    shape = slide.shapes.add_shape(
        MSO_SHAPE.ROUNDED_RECTANGLE if radius else MSO_SHAPE.RECTANGLE,
        Inches(x),
        Inches(y),
        Inches(w),
        Inches(h),
    )
    shape.fill.solid()
    shape.fill.fore_color.rgb = fill
    if line:
        shape.line.color.rgb = line
        shape.line.width = Pt(line_width)
    else:
        shape.line.fill.background()
    return shape


def add_circle(slide, x: float, y: float, d: float, fill: RGBColor, line=None):
    shape = slide.shapes.add_shape(
        MSO_SHAPE.OVAL, Inches(x), Inches(y), Inches(d), Inches(d)
    )
    shape.fill.solid()
    shape.fill.fore_color.rgb = fill
    if line:
        shape.line.color.rgb = line
        shape.line.width = Pt(1)
    else:
        shape.line.fill.background()
    return shape


def add_text(
    slide,
    text: str,
    x: float,
    y: float,
    w: float,
    h: float,
    *,
    size: float = 14,
    color: RGBColor = INK,
    font: str = SANS,
    bold: bool = False,
    italic: bool = False,
    align=PP_ALIGN.LEFT,
    valign=MSO_ANCHOR.TOP,
    margin: float = 0,
    line_spacing: float = 1.0,
    space_after: float = 0,
):
    box = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    box.text_frame.clear()
    box.text_frame.word_wrap = True
    box.text_frame.margin_left = Inches(margin)
    box.text_frame.margin_right = Inches(margin)
    box.text_frame.margin_top = Inches(margin)
    box.text_frame.margin_bottom = Inches(margin)
    box.text_frame.vertical_anchor = valign
    lines = text.split("\n")
    for index, line in enumerate(lines):
        p = box.text_frame.paragraphs[0] if index == 0 else box.text_frame.add_paragraph()
        p.alignment = align
        p.line_spacing = line_spacing
        p.space_after = Pt(space_after)
        run = p.add_run()
        run.text = line
        run.font.name = font
        run.font.size = Pt(size)
        run.font.bold = bold
        run.font.italic = italic
        run.font.color.rgb = color
    return box


def add_eyebrow(slide, text: str, x: float, y: float, *, dark: bool = False):
    add_text(
        slide,
        text.upper(),
        x,
        y,
        7.0,
        0.3,
        size=8.5,
        color=MINT if dark else GREEN_3,
        bold=True,
    )


def add_footer(slide, page: int, source: str = "", *, dark: bool = False):
    color = RGBColor(0x9E, 0xB2, 0xA9) if dark else MUTED
    add_text(slide, "TOPLAM HEALTH INTELLIGENCE", 0.55, 7.15, 2.5, 0.2, size=7.5, color=color, bold=True)
    if source:
        add_text(slide, source, 3.1, 7.15, 7.9, 0.2, size=7.5, color=color)
    add_text(slide, f"{page:02d}", 12.2, 7.12, 0.55, 0.2, size=8, color=color, bold=True, align=PP_ALIGN.RIGHT)


def add_brand(slide, x: float, y: float, *, dark: bool = False, compact: bool = False):
    mark = add_rect(
        slide,
        x,
        y,
        0.36,
        0.36,
        fill=MINT if dark else GREEN,
    )
    mark.adjustments[0] = 0.26
    # Small pulse mark
    line = slide.shapes.add_connector(
        MSO_CONNECTOR.STRAIGHT,
        Inches(x + 0.07),
        Inches(y + 0.19),
        Inches(x + 0.29),
        Inches(y + 0.19),
    )
    line.line.color.rgb = WHITE
    line.line.width = Pt(1.7)
    add_circle(slide, x + 0.255, y + 0.065, 0.06, CLAY)
    if not compact:
        add_text(
            slide,
            "toplam",
            x + 0.48,
            y - 0.02,
            1.4,
            0.3,
            size=20,
            color=WHITE if dark else GREEN,
            font=SERIF,
            bold=True,
        )
        add_text(
            slide,
            "HEALTH INTELLIGENCE",
            x + 0.49,
            y + 0.27,
            1.7,
            0.15,
            size=5.8,
            color=RGBColor(0x9E, 0xB2, 0xA9) if dark else MUTED,
            bold=True,
        )


def add_header(
    slide,
    kicker: str,
    title: str,
    *,
    dark: bool = False,
    x: float = 0.55,
    y: float = 0.48,
    w: float = 10.8,
):
    add_eyebrow(slide, kicker, x, y, dark=dark)
    add_text(
        slide,
        title,
        x,
        y + 0.27,
        w,
        0.9,
        size=30,
        color=WHITE if dark else INK,
        font=SERIF,
        bold=False,
        line_spacing=0.95,
    )


def add_image_fill(slide, path: Path, x: float, y: float, w: float, h: float, border=True):
    image = Image.open(path)
    img_ratio = image.width / image.height
    target_ratio = w / h
    picture = slide.shapes.add_picture(str(path), Inches(x), Inches(y), Inches(w), Inches(h))
    if img_ratio > target_ratio:
        crop = (1 - target_ratio / img_ratio) / 2
        picture.crop_left = crop
        picture.crop_right = crop
    elif img_ratio < target_ratio:
        crop = (1 - img_ratio / target_ratio) / 2
        picture.crop_top = crop
        picture.crop_bottom = crop
    if border:
        shape = add_rect(
            slide,
            x - 0.02,
            y - 0.02,
            w + 0.04,
            h + 0.04,
            fill=PAPER,
            line=RGBColor(0x35, 0x47, 0x3F),
            radius=True,
        )
        shape.fill.background()
        # Shape already added above image; line-only frame at current z order.
    return picture


def add_card(slide, x, y, w, h, title, body, accent, *, dark=False, title_size=13, body_size=10):
    bg = RGBColor(0x16, 0x2B, 0x24) if dark else PAPER
    border = RGBColor(0x35, 0x47, 0x3F) if dark else LINE
    add_rect(slide, x, y, w, h, fill=bg, line=border)
    add_rect(slide, x + 0.18, y + 0.2, 0.08, 0.34, fill=accent, radius=True)
    add_text(
        slide,
        title,
        x + 0.36,
        y + 0.17,
        w - 0.55,
        0.35,
        size=title_size,
        color=WHITE if dark else INK,
        bold=True,
    )
    add_text(
        slide,
        body,
        x + 0.22,
        y + 0.65,
        w - 0.44,
        h - 0.8,
        size=body_size,
        color=RGBColor(0xB7, 0xC9, 0xC0) if dark else INK_SOFT,
        line_spacing=1.12,
    )


def add_pill(slide, text, x, y, w, *, fill=MINT_SOFT, color=GREEN_3, dark=False, size=8):
    add_rect(slide, x, y, w, 0.28, fill=fill, line=None)
    add_text(
        slide,
        text,
        x + 0.08,
        y + 0.055,
        w - 0.16,
        0.18,
        size=size,
        color=color,
        bold=True,
        align=PP_ALIGN.CENTER,
    )


def add_source_dot(slide, x, y, color=CLAY):
    add_circle(slide, x, y, 0.07, color)


def slide_1():
    slide = prs.slides.add_slide(BLANK)
    add_bg(slide, GREEN)
    add_brand(slide, 0.62, 0.5, dark=True)
    add_eyebrow(slide, "Nigeria · Health intelligence", 0.62, 1.42, dark=True)
    add_text(
        slide,
        "Every case counted.\nNo one exposed.",
        0.6,
        1.78,
        6.0,
        1.75,
        size=46,
        color=WHITE,
        font=SERIF,
        line_spacing=0.92,
    )
    add_text(
        slide,
        "A privacy-preserving national health data layer built on WHO ICD-11.",
        0.65,
        3.78,
        5.4,
        0.75,
        size=18,
        color=RGBColor(0xC7, 0xDD, 0xD2),
        line_spacing=1.12,
    )
    add_text(
        slide,
        "Facility workflow · ICD-11 normalisation · Prescription history · De-identified intelligence · Offline-first",
        0.65,
        4.85,
        5.25,
        0.6,
        size=10.5,
        color=RGBColor(0x91, 0xAB, 0x9F),
        line_spacing=1.3,
    )
    add_image_fill(slide, CAP / "admin-overview-dark-1920.png", 6.0, 1.4, 6.7, 3.77, border=True)
    add_pill(slide, "SYNTHETIC DEMO DATA", 6.0, 5.45, 1.72, fill=RGBColor(0x18, 0x3D, 0x31), color=MINT, dark=True)
    add_text(
        slide,
        "Government view · 9 facilities · 9 states · 187 LGAs with safe signal",
        6.0,
        5.88,
        6.4,
        0.35,
        size=9.5,
        color=RGBColor(0xA8, 0xBD, 0xB4),
    )
    add_footer(slide, 1, "Product walkthrough · Nigeria · 2026", dark=True)


def slide_2():
    slide = prs.slides.add_slide(BLANK)
    add_bg(slide, CREAM)
    add_header(
        slide,
        "The problem",
        "Nigeria cannot plan from a thousand names\nfor the same disease.",
    )
    add_card(
        slide,
        0.55,
        2.0,
        3.95,
        2.45,
        "Burden disappears in wording",
        "“Malaria fever”, “MP”, and “P. falciparum malaria” become three different records. The national denominator is incomplete before analysis begins.",
        RED,
    )
    add_card(
        slide,
        4.69,
        2.0,
        3.95,
        2.45,
        "Budgets follow anecdotes",
        "Without comparable disease counts by state, LGA, age and sex, medicines, staff and outreach follow the loudest reports—not the greatest need.",
        CLAY,
    )
    add_card(
        slide,
        8.83,
        2.0,
        3.95,
        2.45,
        "Outbreaks stay local",
        "When one hospital uses a different label, early clusters cannot be compared across facilities. Signals arrive late, if they arrive at all.",
        BLUE,
    )
    add_rect(slide, 0.55, 5.25, 12.23, 1.15, fill=GREEN, line=None)
    add_text(
        slide,
        "“You cannot govern what you cannot compare.”",
        0.9,
        5.56,
        11.5,
        0.5,
        size=24,
        color=WHITE,
        font=SERIF,
        italic=True,
        align=PP_ALIGN.CENTER,
    )
    add_footer(slide, 2, "Problem framing · Toplam")


def slide_3():
    slide = prs.slides.add_slide(BLANK)
    add_bg(slide, PAPER)
    add_header(
        slide,
        "Why ICD-11 is now necessary",
        "One WHO-maintained language, designed\nfor digital health systems.",
        w=11.4,
    )
    # Timeline
    line = slide.shapes.add_connector(
        MSO_CONNECTOR.STRAIGHT, Inches(0.9), Inches(2.0), Inches(12.1), Inches(2.0)
    )
    line.line.color.rgb = LINE
    line.line.width = Pt(2)
    timeline = [
        ("2019", "World Health Assembly adopts ICD-11"),
        ("2022", "ICD-11 comes into effect on 1 January"),
        ("ONGOING", "WHO releases annual updates"),
    ]
    xs = [0.95, 4.85, 8.75]
    for x, (year, body) in zip(xs, timeline):
        add_circle(slide, x, 1.91, 0.18, CLAY)
        add_text(slide, year, x, 2.2, 2.7, 0.4, size=22, color=GREEN, font=SERIF, bold=True)
        add_text(slide, body, x, 2.66, 3.3, 0.65, size=10.5, color=INK_SOFT, line_spacing=1.14)

    add_card(
        slide,
        0.55,
        3.7,
        3.85,
        2.35,
        "One clinical language",
        "Every facility maps familiar local wording to the same ICD-11 code. Lagos, Kano and Yola become comparable.",
        GREEN_3,
        title_size=12.5,
        body_size=9.8,
    )
    add_card(
        slide,
        4.62,
        3.7,
        3.85,
        2.35,
        "Digital by design",
        "The classification is built for modern health information systems, with expression of more clinical detail and digital tooling.",
        BLUE,
        title_size=12.5,
        body_size=9.8,
    )
    add_card(
        slide,
        8.69,
        3.7,
        3.85,
        2.35,
        "A base for AI and research",
        "Consistent coded outcomes, stable features and release metadata reduce label noise. Models learn from health data, not spelling.",
        CLAY,
        title_size=12.5,
        body_size=9.8,
    )
    add_footer(
        slide,
        3,
        "Source: WHO ICD-11 implementation and update materials · background: synthetic Toplam demo",
    )


def slide_4():
    slide = prs.slides.add_slide(BLANK)
    add_bg(slide, GREEN)
    add_header(
        slide,
        "What changes for government",
        "From fragmented registers to a\ngovernable national system.",
        dark=True,
        w=11.4,
    )
    # Decision loop
    steps = [
        ("Facility records", GREEN_2, MINT),
        ("ICD-11 normalisation", GREEN_2, MINT),
        ("Suppressed aggregate", GREEN_2, MINT),
        ("National action", CLAY, GREEN),
    ]
    x_positions = [0.58, 3.55, 6.52, 9.49]
    for index, (label, fill, textcolor) in enumerate(steps):
        add_rect(slide, x_positions[index], 2.0, 2.55, 0.58, fill=fill, line=RGBColor(0x2F, 0x54, 0x45))
        add_text(
            slide,
            label,
            x_positions[index] + 0.08,
            2.16,
            2.39,
            0.22,
            size=8.4,
            color=textcolor,
            bold=True,
            align=PP_ALIGN.CENTER,
        )
        if index < 3:
            arrow = slide.shapes.add_shape(
                MSO_SHAPE.RIGHT_ARROW,
                Inches(x_positions[index] + 2.69),
                Inches(2.17),
                Inches(0.56),
                Inches(0.24),
            )
            arrow.fill.solid()
            arrow.fill.fore_color.rgb = RGBColor(0x5B, 0x7A, 0x6D)
            arrow.line.fill.background()

    add_text(
        slide,
        "Decisions this data can support",
        0.6,
        3.2,
        5.0,
        0.4,
        size=17,
        color=WHITE,
        font=SERIF,
        bold=True,
    )
    decisions = [
        ("01", "Where to deploy outbreak response teams"),
        ("02", "Which medicines and vaccines to procure"),
        ("03", "Which LGAs and age groups need screening"),
        ("04", "Whether programmes are changing disease burden"),
    ]
    for idx, (number, text) in enumerate(decisions):
        y = 3.78 + idx * 0.57
        add_text(slide, number, 0.62, y, 0.45, 0.25, size=9, color=MINT, bold=True)
        add_text(slide, text, 1.15, y - 0.01, 7.1, 0.3, size=11.2, color=RGBColor(0xDC, 0xE9, 0xE2), bold=True)

    add_rect(slide, 8.75, 3.16, 3.9, 3.04, fill=RGBColor(0x0D, 0x36, 0x2A), line=RGBColor(0x2A, 0x50, 0x40))
    add_text(slide, "The public value", 9.05, 3.44, 3.2, 0.3, size=10, color=MINT, bold=True)
    add_text(
        slide,
        "A public health system that can see the same disease the same way across every facility—and act on it without exposing the patient.",
        9.05,
        3.85,
        3.2,
        1.65,
        size=14,
        color=WHITE,
        font=SERIF,
        line_spacing=1.08,
    )
    add_pill(slide, "ICD-11 · k≥5 · k≥10 sensitive", 9.05, 5.63, 2.45, fill=RGBColor(0x1A, 0x42, 0x33), color=MINT)
    add_footer(slide, 4, "Government decision loop · Toplam product model", dark=True)


def slide_5():
    slide = prs.slides.add_slide(BLANK)
    add_bg(slide, CREAM)
    add_header(
        slide,
        "One platform, two frontends",
        "A hospital workspace and a government\nintelligence plane—separated by design.",
    )
    # Two panels
    add_rect(slide, 0.55, 2.0, 5.95, 4.28, fill=PAPER, line=LINE)
    add_rect(slide, 6.83, 2.0, 5.95, 4.28, fill=GREEN, line=GREEN)
    add_pill(slide, "FACILITY PLANE", 0.82, 2.28, 1.4, fill=MINT_SOFT, color=GREEN_3)
    add_pill(slide, "GOVERNMENT PLANE", 7.1, 2.28, 1.65, fill=RGBColor(0x1C, 0x48, 0x38), color=MINT)
    add_text(
        slide,
        "The hospital owns the patient record.",
        0.83,
        2.82,
        5.1,
        0.45,
        size=19,
        color=INK,
        font=SERIF,
    )
    facility_bullets = [
        "Record patient encounters in any familiar clinical wording",
        "Normalise every diagnosis to ICD-11, while keeping the original term",
        "Record structured medicines or an explicit no-medicine decision",
        "Capture consented context: habits, exercise, sleep and adult sexual health",
        "Import Excel/CSV schemas or printed-sheet images with local OCR",
        "Keep working offline; sync safely when the connection returns",
    ]
    add_text(
        slide,
        "\n".join(f"•  {item}" for item in facility_bullets),
        0.84,
        3.47,
        5.16,
        2.25,
        size=10.8,
        color=INK_SOFT,
        line_spacing=1.15,
        space_after=7,
    )
    add_text(
        slide,
        "Browser OCR · Excel schema · IndexedDB offline queue",
        0.84,
        5.72,
        5.2,
        0.27,
        size=8.7,
        color=GREEN_3,
        bold=True,
    )

    add_text(
        slide,
        "Government sees only the safe aggregate.",
        7.12,
        2.82,
        5.1,
        0.45,
        size=19,
        color=WHITE,
        font=SERIF,
    )
    government_bullets = [
        "Disease popularity, geography, age and sex—built from ICD-11 counts",
        "Observed context associations across recent habits and lifestyle",
        "Prescription–diagnosis–demography signals, unadjusted and non-causal",
        "Minimum cell suppression: k=5 standard; k=10 sensitive context",
        "No names, hospital numbers, dates of birth or exact encounter dates",
        "Model-ready CSV and JSON releases with provenance metadata",
    ]
    add_text(
        slide,
        "\n".join(f"•  {item}" for item in government_bullets),
        7.12,
        3.47,
        5.15,
        2.35,
        size=10.8,
        color=RGBColor(0xCF, 0xE1, 0xD7),
        line_spacing=1.15,
        space_after=7,
    )
    add_text(
        slide,
        "Separate aggregate.db · no patient rows · release metadata",
        7.12,
        5.72,
        5.25,
        0.27,
        size=8.7,
        color=MINT,
        bold=True,
    )
    add_footer(slide, 5, "Architecture: separate SQLite stores for facility and government data")


def slide_6():
    slide = prs.slides.add_slide(BLANK)
    add_bg(slide, PAPER)
    add_header(
        slide,
        "Facility workflow",
        "A busy clinic can record once—and keep working\nwhen the network drops.",
    )
    add_image_fill(slide, CAP / "facility-ocr-dark-1920.png", 0.55, 2.03, 7.18, 4.04, border=True)
    steps = [
        ("01", "Record", "Patient details, searchable state/LGA, diagnosis in local wording."),
        ("02", "Normalise", "Map to one ICD-11 code; retain the original clinical term for audit."),
        ("03", "Prescribe", "Structured medicines or no-med decision, plus consented habits and activity."),
        ("04", "Sync", "Save offline first; stable IDs prevent duplicate counts on retry."),
    ]
    for index, (number, title, body) in enumerate(steps):
        y = 2.03 + index * 1.02
        add_rect(slide, 8.05, y, 4.7, 0.84, fill=CREAM, line=LINE)
        add_text(slide, number, 8.22, y + 0.14, 0.35, 0.25, size=9, color=GREEN_3, bold=True)
        add_text(slide, title, 8.7, y + 0.11, 1.1, 0.3, size=11, color=INK, bold=True)
        add_text(slide, body, 9.63, y + 0.11, 2.9, 0.55, size=8.7, color=INK_SOFT, line_spacing=1.08)
    add_pill(slide, "Excel schema + printed-sheet OCR + offline queue", 8.05, 6.16, 4.7, fill=MINT_SOFT, color=GREEN_3)
    add_footer(slide, 6, "Verified in browser: 6/6 printed-register rows mapped; workbook upload mapped to ICD-11")


def slide_7():
    slide = prs.slides.add_slide(BLANK)
    add_bg(slide, CREAM)
    add_header(
        slide,
        "ICD-11 normalisation",
        "The clinic writes naturally.\nThe nation gets one code.",
    )
    rows = [
        ("High BP / hypertension", "BA00", "Essential hypertension"),
        ("Malaria fever / MP", "1F40", "Malaria due to Plasmodium falciparum"),
        ("Pulmonary TB / TB", "1B10", "Tuberculosis of the respiratory system"),
        ("Type 2 diabetes / sugar disease", "5A11", "Type 2 diabetes mellitus"),
        ("Sickle cell / SCD", "3A51", "Sickle cell disorders or other haemoglobinopathies"),
        ("Lassa fever", "1D61.2", "Lassa fever"),
    ]
    add_rect(slide, 0.55, 2.1, 8.2, 3.95, fill=PAPER, line=LINE)
    add_text(slide, "REPORTED IN THE CLINIC", 0.8, 2.3, 2.8, 0.25, size=8, color=MUTED, bold=True)
    add_text(slide, "UNIFIED ICD-11", 8.1, 2.3, 4.1, 0.25, size=8, color=MUTED, bold=True)
    for index, (local, code, title) in enumerate(rows):
        y = 2.72 + index * 0.53
        add_text(slide, local, 0.82, y, 3.3, 0.28, size=11, color=INK_SOFT, bold=True)
        arrow = slide.shapes.add_shape(
            MSO_SHAPE.RIGHT_ARROW,
            Inches(4.1),
            Inches(y + 0.06),
            Inches(0.58),
            Inches(0.19),
        )
        arrow.fill.solid()
        arrow.fill.fore_color.rgb = CLAY
        arrow.line.fill.background()
        add_rect(slide, 4.9, y - 0.04, 0.72, 0.3, fill=MINT_SOFT, line=None)
        add_text(slide, code, 4.94, y + 0.005, 0.64, 0.2, size=9.5, color=GREEN_3, bold=True, align=PP_ALIGN.CENTER)
        add_text(slide, title, 5.78, y, 4.8, 0.3, size=10.3, color=INK, bold=False)

    add_card(
        slide,
        9.0,
        2.1,
        3.78,
        1.72,
        "22 priority conditions",
        "Malaria, hypertension, diabetes, TB, asthma, pneumonia, sickle cell, Lassa, COVID-19, mental health and more.",
        GREEN_3,
        title_size=13,
        body_size=9.4,
    )
    add_card(
        slide,
        9.0,
        4.0,
        3.78,
        2.05,
        "Designed to extend",
        "The catalogue lives in shared ICD-11 data. The architecture can connect to the full WHO ICD-11 MMS/Foundation API.",
        BLUE,
        title_size=13,
        body_size=9.4,
    )
    add_footer(slide, 7, "Local terms mapped through exact synonyms, abbreviations, reviewed fuzzy matches and explicit code selection")


def slide_8():
    slide = prs.slides.add_slide(BLANK)
    add_bg(slide, GREEN)
    add_header(
        slide,
        "Privacy by architecture",
        "Privacy is not a setting.\nIt is the boundary between two databases.",
        dark=True,
        w=11.3,
    )
    # Architecture diagram
    add_rect(slide, 0.55, 2.15, 3.45, 3.1, fill=GREEN_2, line=RGBColor(0x2F, 0x54, 0x45))
    add_pill(slide, "FACILITY PLANE", 0.8, 2.42, 1.4, fill=RGBColor(0x1A, 0x42, 0x33), color=MINT)
    add_text(slide, "Patient-level data", 0.8, 2.92, 2.9, 0.35, size=16, color=WHITE, font=SERIF)
    add_text(
        slide,
        "• Name and hospital number\n• Date of birth and phone\n• Exact encounter date\n• Original clinical wording",
        0.82,
        3.45,
        2.8,
        1.4,
        size=10.5,
        color=RGBColor(0xBD, 0xD1, 0xC6),
        line_spacing=1.2,
        space_after=5,
    )
    add_pill(slide, "SQLite: facility.db", 0.82, 6.0 - 1.02, 1.95, fill=RGBColor(0x1A, 0x42, 0x33), color=MINT)

    add_rect(slide, 4.55, 2.65, 2.1, 2.1, fill=RGBColor(0x10, 0x46, 0x35), line=MINT, line_width=1.2)
    arrow1 = slide.shapes.add_shape(
        MSO_SHAPE.RIGHT_ARROW, Inches(3.98), Inches(3.44), Inches(0.5), Inches(0.3)
    )
    arrow1.fill.solid(); arrow1.fill.fore_color.rgb = MINT; arrow1.line.fill.background()
    add_text(slide, "AGGREGATE\nGATE", 4.72, 2.87, 1.76, 0.5, size=10.5, color=MINT, bold=True, align=PP_ALIGN.CENTER)
    add_text(
        slide,
        "month\nage band\nsex\nLGA\nICD-11",
        4.77,
        3.43,
        1.66,
        1.0,
        size=9.3,
        color=RGBColor(0xD7, 0xE8, 0xDF),
        align=PP_ALIGN.CENTER,
        line_spacing=1.08,
    )
    arrow2 = slide.shapes.add_shape(
        MSO_SHAPE.RIGHT_ARROW, Inches(6.72), Inches(3.44), Inches(0.52), Inches(0.3)
    )
    arrow2.fill.solid(); arrow2.fill.fore_color.rgb = MINT; arrow2.line.fill.background()

    add_rect(slide, 7.32, 2.15, 5.45, 3.1, fill=PAPER, line=LINE)
    add_pill(slide, "GOVERNMENT PLANE", 7.57, 2.42, 1.65, fill=MINT_SOFT, color=GREEN_3)
    add_text(slide, "De-identified intelligence", 7.57, 2.92, 4.8, 0.35, size=16, color=INK, font=SERIF)
    add_text(
        slide,
        "• Counts by disease, place, age and sex\n• National prescription–diagnosis–demography outcomes\n• Standard cells suppressed below k=5\n• Sensitive context national-only, quarterly, k=10\n• No patient table in this database",
        7.58,
        3.45,
        4.85,
        1.65,
        size=10.5,
        color=INK_SOFT,
        line_spacing=1.17,
        space_after=5,
    )
    add_pill(slide, "SQLite: aggregate.db", 7.58, 5.26, 1.95, fill=CREAM_DEEP, color=GREEN_3)
    add_pill(slide, "k=5 standard", 9.7, 5.26, 1.1, fill=MINT_SOFT, color=GREEN_3)
    add_pill(slide, "k=10 sensitive", 10.92, 5.26, 1.25, fill=CLAY_SOFT, color=CLAY)

    add_text(
        slide,
        "Built around NDPA 2023 principles: purpose limitation · minimum necessary data · confidentiality · storage limitation.",
        0.6,
        6.02,
        12.2,
        0.35,
        size=10,
        color=RGBColor(0xBF, 0xD3, 0xC8),
        align=PP_ALIGN.CENTER,
    )
    add_footer(slide, 8, "Two physically separate stores · government API never queries patient rows", dark=True)


def slide_9():
    slide = prs.slides.add_slide(BLANK)
    add_bg(slide, PAPER)
    add_header(
        slide,
        "Government intelligence",
        "A national picture built from safe,\ncomparable cells.",
    )
    add_image_fill(slide, CAP / "admin-overview-dark-1920.png", 0.55, 1.95, 8.1, 4.56, border=True)
    metrics = [
        ("8,752", "reported diagnoses", GREEN_3),
        ("9", "reporting facilities", BLUE),
        ("187", "LGAs with safe signal", CLAY),
        ("22", "ICD-11 conditions", GREEN_3),
        ("41", "cells withheld", RED),
    ]
    for index, (value, label, color) in enumerate(metrics):
        y = 1.95 + index * 0.85
        add_rect(slide, 9.02, y, 3.75, 0.68, fill=CREAM, line=LINE)
        add_text(slide, value, 9.24, y + 0.13, 1.0, 0.35, size=20, color=color, font=SERIF, bold=True)
        add_text(slide, label, 10.33, y + 0.21, 2.2, 0.26, size=9.2, color=INK_SOFT, bold=True)
    add_text(
        slide,
        "Synthetic demonstration dataset · 12 months · 2026",
        9.04,
        6.36,
        3.7,
        0.3,
        size=8.3,
        color=MUTED,
    )
    add_footer(slide, 9, "Charts and exports are built only from cells meeting the configured privacy threshold")


def slide_10():
    slide = prs.slides.add_slide(BLANK)
    add_bg(slide, GREEN)
    add_header(
        slide,
        "Context & observed associations",
        "See what is shaping disease.\nNever who is living with it.",
        dark=True,
    )
    add_image_fill(slide, CAP / "admin-context-dark-1920.png", 0.55, 1.98, 7.75, 4.36, border=True)
    add_text(slide, "What doctors can record", 8.66, 2.05, 4.0, 0.35, size=18, color=WHITE, font=SERIF)
    context_items = [
        ("Tobacco & alcohol", "Recent habits"),
        ("Last exercise or sport", "Physical activity"),
        ("Usual sleep", "Rest and recovery"),
        ("Last sexual intercourse", "Adult 18+ · consent"),
        ("New sexual partner", "Adult 18+ · consent"),
    ]
    for idx, (title, sub) in enumerate(context_items):
        y = 2.58 + idx * 0.53
        add_circle(slide, 8.68, y + 0.08, 0.075, RED if idx >= 3 else CLAY)
        add_text(slide, title, 8.88, y, 2.55, 0.26, size=10.5, color=WHITE, bold=True)
        add_text(slide, sub, 11.37, y + 0.015, 1.35, 0.25, size=8.3, color=RGBColor(0x9E, 0xB6, 0xAA), bold=True)
    add_rect(slide, 8.66, 5.42, 4.05, 1.18, fill=RGBColor(0x11, 0x42, 0x34), line=RGBColor(0x2E, 0x54, 0x45))
    add_text(
        slide,
        "Sensitive context is never geotagged. Every answer cell is national, quarterly and withheld below k=10.",
        8.88,
        5.61,
        3.58,
        0.65,
        size=9.4,
        color=RGBColor(0xC7, 0xDD, 0xD2),
        line_spacing=1.14,
    )
    add_text(
        slide,
        "Demo signals: depression & 7–8h sleep −25.3pp · HIV & new partner +24.1pp · heart failure & current tobacco higher.",
        0.6,
        6.55,
        12.0,
        0.3,
        size=8.7,
        color=RGBColor(0x9E, 0xB6, 0xAA),
    )
    add_footer(slide, 10, "Descriptive, unadjusted, non-causal associations from consented synthetic encounters", dark=True)


def slide_11():
    slide = prs.slides.add_slide(BLANK)
    add_bg(slide, CREAM)
    add_header(
        slide,
        "Resilience & interoperability",
        "Built for the days when the network\nis not there.",
    )
    add_card(
        slide,
        0.55,
        2.0,
        3.95,
        1.98,
        "Excel batch intake",
        "Downloadable Toplam schema with PatientEncounters, all 774 LGAs, 22 ICD-11 reference rows and field instructions. Uploaded test rows mapped and filled the facility DB.",
        GREEN_3,
        title_size=13,
        body_size=9.8,
    )
    add_card(
        slide,
        4.69,
        2.0,
        3.95,
        1.98,
        "OCR for printed registers",
        "English language model and OCR core ship locally. Image enhancement and table reconstruction read a printed sheet; the image is never uploaded.",
        BLUE,
        title_size=13,
        body_size=9.8,
    )
    add_card(
        slide,
        8.83,
        2.0,
        3.95,
        1.98,
        "Offline-first sync",
        "Encounters and batches write to IndexedDB first. Stable client IDs make retries idempotent; reconnection triggers automatic sync.",
        CLAY,
        title_size=13,
        body_size=9.8,
    )
    add_image_fill(slide, CAP / "facility-ocr-dark-1920.png", 1.35, 4.28, 10.6, 2.45, border=True)
    add_footer(slide, 11, "Tested end to end in the browser: OCR 6/6 rows mapped · offline queue synced once on reconnect")


def slide_12():
    slide = prs.slides.add_slide(BLANK)
    add_bg(slide, PAPER)
    add_header(
        slide,
        "Implementation roadmap",
        "A focused government pilot can prove the\nnational standard before scale.",
    )
    phases = [
        (
            "PHASE 1 · 0–90 DAYS",
            "Prove the loop",
            "1 state · 10 facilities\nICD-11 priority catalogue\nExcel + OCR + offline queue\nPrivacy and data-protection review",
            GREEN_3,
            MINT_SOFT,
        ),
        (
            "PHASE 2 · 3–6 MONTHS",
            "Make it institutional",
            "SSO + role-based access\nState-wide onboarding\nFull WHO ICD-11 API connection\nNDHIS / EMR integration design",
            BLUE,
            BLUE_SOFT,
        ),
        (
            "PHASE 3 · 6–18 MONTHS",
            "Scale the intelligence",
            "National aggregate releases\nContext & risk-factor monitoring\nResearch and ML data products\nIndependent audit cycle",
            CLAY,
            CLAY_SOFT,
        ),
    ]
    for index, (phase, title, body, accent, soft) in enumerate(phases):
        x = 0.55 + index * 4.15
        add_rect(slide, x, 2.05, 3.83, 3.15, fill=CREAM, line=LINE)
        add_rect(slide, x, 2.05, 3.83, 0.1, fill=accent, radius=True)
        add_text(slide, phase, x + 0.22, 2.35, 3.4, 0.25, size=8.2, color=accent, bold=True)
        add_text(slide, title, x + 0.22, 2.72, 3.35, 0.4, size=19, color=INK, font=SERIF)
        add_text(slide, body, x + 0.22, 3.3, 3.35, 1.55, size=9.7, color=INK_SOFT, line_spacing=1.2, space_after=4)
    add_rect(slide, 0.55, 5.55, 12.23, 1.05, fill=GREEN, line=None)
    add_text(
        slide,
        "Government asks:  · nominate pilot facilities  · approve ICD-11 coding policy  · establish a data governance group  · fund the independent privacy review",
        0.88,
        5.88,
        11.6,
        0.35,
        size=10.3,
        color=WHITE,
        bold=True,
        align=PP_ALIGN.CENTER,
    )
    add_footer(slide, 12, "Roadmap · Toplam product and deployment plan")


def slide_13():
    slide = prs.slides.add_slide(BLANK)
    add_bg(slide, GREEN)
    add_brand(slide, 0.65, 0.55, dark=True)
    add_eyebrow(slide, "Next step", 0.65, 1.5, dark=True)
    add_text(
        slide,
        "Start with one state.\nSee the national picture.",
        0.62,
        1.9,
        7.2,
        1.65,
        size=42,
        color=WHITE,
        font=SERIF,
        line_spacing=0.94,
    )
    add_text(
        slide,
        "Approve a 10-facility pilot and let the data show what becomes possible when every diagnosis speaks one language.",
        0.65,
        3.85,
        6.0,
        0.9,
        size=16,
        color=RGBColor(0xC5, 0xDA, 0xCF),
        line_spacing=1.2,
    )
    asks = [
        "Nominate pilot facilities and a clinical lead",
        "Confirm ICD-11 as the reporting standard",
        "Complete data protection and governance review",
        "Agree success measures and public reporting cadence",
    ]
    for idx, ask in enumerate(asks):
        y = 5.05 + idx * 0.37
        add_circle(slide, 0.68, y + 0.07, 0.075, MINT)
        add_text(slide, ask, 0.9, y, 6.0, 0.28, size=10.5, color=RGBColor(0xDF, 0xE9, 0xE3), bold=True)
    add_rect(slide, 7.3, 1.8, 5.35, 4.65, fill=RGBColor(0x0C, 0x36, 0x29), line=RGBColor(0x2B, 0x53, 0x43))
    add_text(slide, "PILOT SUCCESS MEASURES", 7.65, 2.15, 4.6, 0.3, size=9, color=MINT, bold=True)
    measures = [
        ("ICD-11 mapping rate", "≥ 95% of reported diagnoses"),
        ("Time from encounter to aggregate", "Near real-time when online"),
        ("Offline sync reliability", "No duplicate or lost records"),
        ("Privacy performance", "Zero sub-threshold cells published"),
        ("Reporting comparability", "Same code, same meaning across sites"),
    ]
    for idx, (label, value) in enumerate(measures):
        y = 2.7 + idx * 0.66
        add_text(slide, label, 7.68, y, 2.55, 0.27, size=9.8, color=RGBColor(0xBE, 0xD2, 0xC7), bold=True)
        add_text(slide, value, 10.15, y, 2.05, 0.27, size=9.4, color=WHITE, bold=True)
        line = slide.shapes.add_connector(
            MSO_CONNECTOR.STRAIGHT, Inches(7.68), Inches(y + 0.42), Inches(12.08), Inches(y + 0.42)
        )
        line.line.color.rgb = RGBColor(0x28, 0x4D, 0x3E)
        line.line.width = Pt(0.7)
    add_text(
        slide,
        "toplam · Health Intelligence for Nigeria",
        0.65,
        6.72,
        5.5,
        0.3,
        size=10,
        color=MINT,
        bold=True,
    )
    add_footer(slide, 13, "Demo data is synthetic · live deployment requires governance, security and legal review", dark=True)


def slide_14():
    slide = prs.slides.add_slide(BLANK)
    add_bg(slide, CREAM)
    add_header(slide, "Appendix", "Sources, boundaries and what is real today.")
    add_card(
        slide,
        0.55,
        1.95,
        6.0,
        2.25,
        "Verified in this implementation",
        "• ICD-11 priority catalogue and synonym/fuzzy mapping\n• Separate facility and aggregate SQLite databases\n• Curated 49-medicine catalogue and prescription history\n• National prescription–disease–demography aggregates\n• k=5 standard suppression; k=10 sensitive suppression\n• 37 states/FCT and 774 LGAs\n• Excel template, OCR, offline sync IDs, context consent and minor protections",
        GREEN_3,
        title_size=13,
        body_size=9.8,
    )
    add_card(
        slide,
        6.83,
        1.95,
        5.95,
        2.25,
        "Before live clinical deployment",
        "• SSO, RBAC and facility tenancy checks\n• TLS, encrypted volumes and backup/restore\n• Retention/deletion workflows\n• Full WHO ICD-11 MMS/Foundation API connection\n• Independent security and data-protection review",
        CLAY,
        title_size=13,
        body_size=9.8,
    )
    add_text(slide, "Sources", 0.62, 4.65, 2.0, 0.3, size=15, color=INK, font=SERIF, bold=True)
    references = [
        "WHO — International Classification of Diseases: who.int/standards/classifications/classification-of-diseases",
        "WHO — 2025 update to ICD-11: who.int/philippines/news/detail-global/14-02-2025-who-releases-2025-update-to-the-international-classification-of-diseases-(icd-11)",
        "WHO — ICD API and FHIR support: icd.who.int/docs/icd-api/ICDAPI-FHIR-Support/",
        "Nigeria Data Protection Commission — NDP Act 2023: ndpc.gov.ng/Home/About",
    ]
    add_text(
        slide,
        "\n".join(f"•  {ref}" for ref in references),
        0.65,
        5.08,
        12.0,
        1.55,
        size=9.4,
        color=INK_SOFT,
        line_spacing=1.25,
        space_after=5,
    )
    add_footer(slide, 14, "Toplam pitch deck · built from the working product · synthetic demo data")


for build_slide in [
    slide_1,
    slide_2,
    slide_3,
    slide_4,
    slide_5,
    slide_6,
    slide_7,
    slide_8,
    slide_9,
    slide_10,
    slide_11,
    slide_12,
    slide_13,
    slide_14,
]:
    build_slide()

OUT.parent.mkdir(parents=True, exist_ok=True)
prs.save(OUT)
print(f"Wrote {OUT} ({OUT.stat().st_size} bytes)")
