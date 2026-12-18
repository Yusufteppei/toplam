#!/usr/bin/env python3
"""Render the generated PPTX to a faithful HTML slide deck for Chrome PDF export."""

from __future__ import annotations

import html
import subprocess
from pathlib import Path

from pptx import Presentation
from pptx.enum.dml import MSO_FILL
from pptx.enum.shapes import MSO_AUTO_SHAPE_TYPE, MSO_SHAPE_TYPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN

ROOT = Path(__file__).resolve().parent.parent
DECK_DIR = ROOT / "deliverables" / "pitch-deck"
PPTX = DECK_DIR / "toplam-pitch-deck.pptx"
OUT_HTML = DECK_DIR / "toplam-pitch-deck.html"
OUT_PDF = DECK_DIR / "toplam-pitch-deck.pdf"
ASSETS = DECK_DIR / "pdf-assets"
SW = 13.333
SH = 7.5


def pct_x(value) -> float:
    return value / 914400 / SW * 100


def pct_y(value) -> float:
    return value / 914400 / SH * 100


def rgb_hex(color) -> str | None:
    try:
        value = str(color.rgb)
        return f"#{value}" if len(value) == 6 else None
    except Exception:
        return None


def solid_fill(shape) -> str | None:
    try:
        if shape.fill.type == MSO_FILL.SOLID:
            return rgb_hex(shape.fill.fore_color)
    except Exception:
        pass
    return None


def solid_line(shape) -> tuple[str | None, float]:
    try:
        if shape.line.fill.type == MSO_FILL.SOLID:
            return rgb_hex(shape.line.color), max(0.6, shape.line.width.pt)
    except Exception:
        pass
    return None, 0


def align_css(alignment) -> str:
    if alignment == PP_ALIGN.CENTER:
        return "center"
    if alignment == PP_ALIGN.RIGHT:
        return "right"
    if alignment == PP_ALIGN.JUSTIFY:
        return "justify"
    return "left"


def render_text(shape) -> str:
    tf = shape.text_frame
    anchor = {
        MSO_ANCHOR.MIDDLE: "center",
        MSO_ANCHOR.BOTTOM: "flex-end",
    }.get(tf.vertical_anchor, "flex-start")
    paragraphs = []
    for paragraph in tf.paragraphs:
        text = "".join(run.text for run in paragraph.runs) or paragraph.text
        if not text:
            continue
        run = next((item for item in paragraph.runs if item.text), None)
        size = run.font.size.pt if run and run.font.size else 12
        font = run.font.name if run and run.font.name else "Arial"
        bold = bool(run and run.font.bold)
        italic = bool(run and run.font.italic)
        color = rgb_hex(run.font.color) if run else None
        color = color or "#183128"
        alignment = align_css(paragraph.alignment)
        line_height = paragraph.line_spacing
        if not isinstance(line_height, (int, float)) or line_height <= 0:
            line_height = 1.05
        space_after = paragraph.space_after.pt if paragraph.space_after else 0
        paragraphs.append(
            f'<div style="font-size:{size}pt;font-family:\'{html.escape(font)}\',Arial,sans-serif;'
            f"font-weight:{700 if bold else 400};font-style:{'italic' if italic else 'normal'};"
            f"color:{color};text-align:{alignment};line-height:{line_height};"
            f'margin:0 0 {space_after}pt 0;white-space:pre-wrap;">{html.escape(text)}</div>'
        )
    if not paragraphs:
        return ""
    return (
        f'<div class="shape text" style="display:flex;flex-direction:column;'
        f'justify-content:{anchor};overflow:visible;">{"".join(paragraphs)}</div>'
    )


def render_shape(shape, slide_idx: int, shape_idx: int) -> str:
    left = pct_x(shape.left)
    top = pct_y(shape.top)
    width = pct_x(shape.width)
    height = pct_y(shape.height)
    common = f"left:{left:.4f}%;top:{top:.4f}%;width:{width:.4f}%;height:{height:.4f}%;"

    if shape.shape_type == MSO_SHAPE_TYPE.PICTURE:
        image = shape.image
        ASSETS.mkdir(parents=True, exist_ok=True)
        asset = ASSETS / f"slide-{slide_idx:02d}-shape-{shape_idx:02d}.{image.ext}"
        asset.write_bytes(image.blob)
        return (
            f'<img class="shape image" src="pdf-assets/{asset.name}" '
            f'style="{common}object-fit:cover;" alt="">'
        )

    if shape.shape_type == MSO_SHAPE_TYPE.LINE:
        color, line_width = solid_line(shape)
        if not color:
            return ""
        thickness = max(0.08, line_width / 72 * 100 / SH)
        return (
            f'<div class="shape connector" style="left:{left:.4f}%;top:{top:.4f}%;'
            f'width:{width:.4f}%;height:{thickness:.4f}%;background:{color};"></div>'
        )

    if shape.shape_type == MSO_SHAPE_TYPE.AUTO_SHAPE:
        fill = solid_fill(shape)
        line_color, line_width = solid_line(shape)
        auto_type = getattr(shape, "auto_shape_type", None)
        style = [common]
        if fill:
            style.append(f"background:{fill};")
        if line_color:
            style.append(f"border:{line_width}pt solid {line_color};")
        if auto_type == MSO_AUTO_SHAPE_TYPE.OVAL:
            style.append("border-radius:50%;")
        elif auto_type == MSO_AUTO_SHAPE_TYPE.ROUNDED_RECTANGLE:
            style.append("border-radius:min(1.0vw,0.55vw);")
        elif auto_type == MSO_AUTO_SHAPE_TYPE.RIGHT_ARROW:
            style.append(
                "clip-path:polygon(0 31%,64% 31%,64% 0,100% 50%,64% 100%,64% 69%,0 69%);"
            )
        if shape.has_text_frame and shape.text_frame.text.strip():
            return (
                f'<div class="shape auto" style="{"".join(style)}">'
                f"{render_text(shape)}</div>"
            )
        return f'<div class="shape auto" style="{"".join(style)}"></div>'

    if shape.has_text_frame and shape.text_frame.text.strip():
        return f'<div class="shape text" style="{common}">{render_text(shape)}</div>'
    return ""


def main() -> None:
    prs = Presentation(PPTX)
    ASSETS.mkdir(parents=True, exist_ok=True)
    for stale in ASSETS.glob("*"):
        if stale.is_file():
            stale.unlink()
    slides_html = []
    for slide_idx, slide in enumerate(prs.slides, start=1):
        pieces = []
        for shape_idx, shape in enumerate(slide.shapes, start=1):
            rendered = render_shape(shape, slide_idx, shape_idx)
            if rendered:
                pieces.append(rendered)
        slides_html.append(
            f'<section class="slide" id="slide-{slide_idx}">{"".join(pieces)}</section>'
        )

    document = f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Toplam Pitch Deck</title>
<style>
  @page {{ size: 13.333in 7.5in; margin: 0; }}
  * {{ box-sizing: border-box; }}
  html, body {{ margin: 0; padding: 0; background: #fff; }}
  .slide {{
    position: relative;
    width: 13.333in;
    height: 7.5in;
    overflow: hidden;
    page-break-after: always;
    break-after: page;
    background: #fff;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }}
  .slide:last-child {{ page-break-after: auto; break-after: auto; }}
  .shape {{ position: absolute; box-sizing: border-box; }}
  .image {{ display: block; }}
  .text {{ z-index: 5; }}
</style>
</head>
<body>
{''.join(slides_html)}
</body>
</html>
"""
    OUT_HTML.write_text(document, encoding="utf-8")
    print(f"Wrote {OUT_HTML}")

    subprocess.run(
        [
            "google-chrome",
            "--headless=new",
            "--no-sandbox",
            "--disable-gpu",
            "--allow-file-access-from-files",
            "--no-pdf-header-footer",
            f"--print-to-pdf={OUT_PDF}",
            OUT_HTML.as_uri(),
        ],
        check=True,
    )
    print(f"Wrote {OUT_PDF}")


if __name__ == "__main__":
    main()
