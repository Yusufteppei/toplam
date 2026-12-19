#!/usr/bin/env python3
"""Render the generated PPTX to a faithful HTML slide deck for Chrome PDF export."""

from __future__ import annotations

import html
import shutil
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
PUBLIC_DECK_DIR = ROOT / "public" / "pitch-deck"
PUBLIC_HTML = PUBLIC_DECK_DIR / "index.html"
PUBLIC_ASSETS = PUBLIC_DECK_DIR / "pdf-assets"
SW = 13.333
SH = 7.5

PRESENTATION_TEMPLATE = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="Toplam pitch deck — ICD-11 health intelligence for Nigeria.">
<title>Toplam Pitch Deck</title>
<style>
  :root {
    --deck-bg: #041d16;
    --deck-ink: #fffdf8;
    --deck-muted: #9eb8ac;
    --deck-line: rgba(255, 255, 255, 0.16);
    --mint: #72c79e;
    --clay: #e2a070;
  }

  * { box-sizing: border-box; }

  html, body {
    margin: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: var(--deck-bg);
    color: var(--deck-ink);
    font-family: Arial, Helvetica, sans-serif;
  }

  .deck-backdrop {
    position: fixed;
    inset: 0;
    background:
      radial-gradient(circle at 14% 10%, rgba(114, 199, 158, 0.16), transparent 30%),
      radial-gradient(circle at 86% 90%, rgba(226, 160, 112, 0.13), transparent 30%),
      var(--deck-bg);
  }

  .deck-viewport {
    position: fixed;
    inset: 0;
    overflow: hidden;
  }

  .deck-stage {
    position: absolute;
    left: 0;
    top: 0;
    width: 1280px;
    height: 720px;
    transform-origin: top left;
  }

  .slide {
    position: absolute;
    inset: 0;
    display: block;
    width: 1280px;
    height: 720px;
    overflow: hidden;
    opacity: 0;
    visibility: hidden;
    pointer-events: none;
    background: #fff;
    box-shadow: 0 32px 100px rgba(0, 0, 0, 0.48);
    transition: opacity 0.22s ease, visibility 0.22s ease;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  .slide.active {
    opacity: 1;
    visibility: visible;
    pointer-events: auto;
  }

  .shape { position: absolute; box-sizing: border-box; }
  .image { display: block; }
  .text { z-index: 5; }

  .deck-top,
  .deck-bottom {
    position: fixed;
    left: 0;
    right: 0;
    z-index: 50;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    transition: opacity 0.2s ease;
  }

  .deck-top {
    top: 0;
    padding: 16px 22px;
    background: linear-gradient(180deg, rgba(4, 24, 18, 0.88), transparent);
  }

  .deck-bottom {
    bottom: 0;
    justify-content: center;
    padding: 18px 22px 26px;
    background: linear-gradient(0deg, rgba(4, 24, 18, 0.94), transparent);
  }

  body.chrome-hidden .deck-top,
  body.chrome-hidden .deck-bottom {
    opacity: 0;
    pointer-events: none;
  }

  .deck-brand {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    color: var(--deck-ink);
    text-decoration: none;
    font-family: Georgia, serif;
    font-size: 22px;
    font-weight: 600;
    letter-spacing: -0.025em;
  }

  .deck-brand img {
    width: 29px;
    height: 29px;
    border-radius: 8px;
  }

  .deck-brand small {
    margin-left: 5px;
    padding-left: 12px;
    border-left: 1px solid var(--deck-line);
    color: var(--deck-muted);
    font-family: Arial, sans-serif;
    font-size: 9.5px;
    font-weight: 800;
    letter-spacing: 0.09em;
    text-transform: uppercase;
  }

  .deck-hint {
    color: var(--deck-muted);
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.04em;
  }

  .deck-controls {
    display: flex;
    align-items: center;
    gap: 9px;
    max-width: calc(100vw - 24px);
    padding: 7px 9px;
    border: 1px solid var(--deck-line);
    border-radius: 999px;
    background: rgba(7, 30, 23, 0.86);
    box-shadow: 0 16px 42px rgba(0, 0, 0, 0.34);
    backdrop-filter: blur(12px);
  }

  .deck-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    padding: 0;
    border: 1px solid var(--deck-line);
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.06);
    color: var(--deck-ink);
    font-size: 17px;
    line-height: 1;
    cursor: pointer;
    transition: background 0.15s ease, border-color 0.15s ease;
  }

  .deck-btn:hover,
  .deck-btn:focus-visible {
    border-color: rgba(114, 199, 158, 0.7);
    background: rgba(114, 199, 158, 0.18);
    outline: none;
  }

  .deck-fullscreen {
    width: auto;
    padding: 0 13px;
    border-radius: 999px;
    gap: 7px;
    font-size: 9.5px;
    font-weight: 800;
    letter-spacing: 0.07em;
    text-transform: uppercase;
  }

  .deck-dots {
    display: flex;
    align-items: center;
    gap: 5px;
    padding: 0 6px;
  }

  .deck-dot {
    width: 7px;
    height: 7px;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.24);
    cursor: pointer;
    transition: width 0.18s ease, background 0.18s ease;
  }

  .deck-dot.active {
    width: 22px;
    background: var(--mint);
  }

  .deck-counter {
    min-width: 48px;
    text-align: center;
    color: var(--deck-ink);
    font-size: 10.5px;
    font-weight: 800;
    letter-spacing: 0.04em;
  }

  .deck-divider {
    width: 1px;
    height: 22px;
    margin: 0 2px;
    background: var(--deck-line);
  }

  .deck-download {
    padding: 8px 9px;
    border-radius: 999px;
    color: #d5e8df;
    font-size: 9.5px;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-decoration: none;
    text-transform: uppercase;
    transition: background 0.15s ease, color 0.15s ease;
  }

  .deck-download:hover,
  .deck-download:focus-visible {
    background: rgba(255, 255, 255, 0.09);
    color: #fff;
    outline: none;
  }

  .deck-progress {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 60;
    height: 3px;
    background: rgba(255, 255, 255, 0.08);
  }

  .deck-progress span {
    display: block;
    width: 0;
    height: 100%;
    background: linear-gradient(90deg, var(--mint), var(--clay));
    transition: width 0.22s ease;
  }

  @media (max-width: 720px) {
    .deck-hint,
    .deck-download,
    .deck-divider,
    .deck-brand small,
    .deck-fullscreen-label {
      display: none;
    }

    .deck-top {
      padding: 11px 14px;
    }

    .deck-bottom {
      padding: 12px 10px 20px;
    }

    .deck-controls {
      gap: 5px;
      padding: 6px 7px;
    }

    .deck-btn {
      width: 33px;
      height: 33px;
    }

    .deck-fullscreen {
      width: 33px;
      padding: 0;
    }

    .deck-dots {
      max-width: 145px;
      overflow: hidden;
      padding: 0 2px;
    }

    .deck-counter {
      min-width: 42px;
      font-size: 9.5px;
    }
  }

  @media print {
    @page { size: 13.333in 7.5in; margin: 0; }

    html, body {
      width: auto;
      height: auto;
      overflow: visible;
      background: #fff;
    }

    .deck-backdrop,
    .deck-top,
    .deck-bottom,
    .deck-progress {
      display: none !important;
    }

    .deck-viewport { position: static; }

    .deck-stage {
      position: static;
      width: auto;
      height: auto;
      transform: none !important;
    }

    .slide {
      position: relative;
      display: block !important;
      width: 13.333in;
      height: 7.5in;
      opacity: 1 !important;
      visibility: visible !important;
      page-break-after: always;
      break-after: page;
      box-shadow: none;
    }

    .slide:last-child {
      page-break-after: auto;
      break-after: auto;
    }
  }
</style>
</head>
<body>
<div class="deck-backdrop" aria-hidden="true"></div>

<header class="deck-top">
  <a class="deck-brand" href="/" aria-label="Back to Toplam website">
    <img src="/favicon.svg" alt="">
    toplam
    <small>Pitch deck</small>
  </a>
  <span class="deck-hint">Use ← → or swipe · F for fullscreen</span>
</header>

<main class="deck-viewport" aria-label="Toplam pitch deck presentation">
  <div class="deck-stage" id="deck-stage">
__SLIDES__
  </div>
</main>

<footer class="deck-bottom">
  <nav class="deck-controls" aria-label="Presentation controls">
    <button class="deck-btn" id="deck-prev" type="button" aria-label="Previous slide">←</button>
    <div class="deck-dots" id="deck-dots" aria-label="Go to slide"></div>
    <span class="deck-counter" id="deck-counter" aria-live="polite">1 / 14</span>
    <button class="deck-btn" id="deck-next" type="button" aria-label="Next slide">→</button>
    <span class="deck-divider" aria-hidden="true"></span>
    <button class="deck-btn deck-fullscreen" id="deck-fullscreen" type="button" aria-label="Toggle fullscreen">
      <span aria-hidden="true">⛶</span>
      <span class="deck-fullscreen-label">Fullscreen</span>
    </button>
    <a class="deck-download" href="/pitch-deck/toplam-pitch-deck.pdf" download>PDF</a>
    <a class="deck-download" href="/pitch-deck/toplam-pitch-deck.pptx" download>PPTX</a>
  </nav>
</footer>

<div class="deck-progress" aria-hidden="true"><span id="deck-progress-bar"></span></div>

<script>
(() => {
  const slides = Array.from(document.querySelectorAll(".slide"));
  const stage = document.getElementById("deck-stage");
  const counter = document.getElementById("deck-counter");
  const progress = document.getElementById("deck-progress-bar");
  const dotsHost = document.getElementById("deck-dots");
  const prevButton = document.getElementById("deck-prev");
  const nextButton = document.getElementById("deck-next");
  const fullscreenButton = document.getElementById("deck-fullscreen");
  let current = 0;
  let chromeTimer;
  let touchStartX = null;

  const dots = slides.map((slide, index) => {
    slide.setAttribute("role", "group");
    slide.setAttribute("aria-roledescription", "slide");
    slide.setAttribute("aria-label", `${index + 1} of ${slides.length}`);
    slide.setAttribute("aria-hidden", "true");
    const dot = document.createElement("button");
    dot.className = "deck-dot";
    dot.type = "button";
    dot.setAttribute("aria-label", `Go to slide ${index + 1}`);
    dot.addEventListener("click", () => show(index));
    dotsHost.appendChild(dot);
    return dot;
  });

  function fromHash() {
    const match = window.location.hash.match(/slide-(\\d+)/);
    if (!match) return 0;
    return Math.max(0, Math.min(slides.length - 1, Number(match[1]) - 1));
  }

  function show(next, updateHash = true) {
    current = Math.max(0, Math.min(slides.length - 1, next));
    slides.forEach((slide, index) => {
      const active = index === current;
      slide.classList.toggle("active", active);
      slide.setAttribute("aria-hidden", active ? "false" : "true");
      dots[index].classList.toggle("active", active);
      if (active) {
        dots[index].setAttribute("aria-current", "true");
      } else {
        dots[index].removeAttribute("aria-current");
      }
    });
    counter.textContent = `${current + 1} / ${slides.length}`;
    progress.style.width = `${((current + 1) / slides.length) * 100}%`;
    if (updateHash) {
      window.history.replaceState(null, "", `#slide-${current + 1}`);
    }
  }

  function fit() {
    const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    stage.style.transform = `scale(${scale})`;
    stage.style.left = `${(window.innerWidth - 1280 * scale) / 2}px`;
    stage.style.top = `${(window.innerHeight - 720 * scale) / 2}px`;
  }

  function revealChrome() {
    document.body.classList.remove("chrome-hidden");
    window.clearTimeout(chromeTimer);
    chromeTimer = window.setTimeout(() => {
      document.body.classList.add("chrome-hidden");
    }, 3400);
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Fullscreen may be unavailable in embedded or restricted browsers.
    }
  }

  prevButton.addEventListener("click", () => show(current - 1));
  nextButton.addEventListener("click", () => show(current + 1));
  fullscreenButton.addEventListener("click", () => void toggleFullscreen());

  document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const tagName = event.target && event.target.tagName;
    if (
      (event.key === " " || event.key === "Enter") &&
      ["BUTTON", "A", "INPUT", "TEXTAREA"].includes(tagName)
    ) {
      return;
    }
    if (["ArrowRight", "ArrowDown", "PageDown", " ", "Enter"].includes(event.key)) {
      event.preventDefault();
      show(current + 1);
      revealChrome();
    } else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace"].includes(event.key)) {
      event.preventDefault();
      show(current - 1);
      revealChrome();
    } else if (event.key === "Home") {
      event.preventDefault();
      show(0);
      revealChrome();
    } else if (event.key === "End") {
      event.preventDefault();
      show(slides.length - 1);
      revealChrome();
    } else if (event.key.toLowerCase() === "f") {
      event.preventDefault();
      void toggleFullscreen();
      revealChrome();
    }
  });

  window.addEventListener("resize", fit);
  window.addEventListener("hashchange", () => show(fromHash(), false));
  window.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "mouse") touchStartX = event.clientX;
    revealChrome();
  });
  window.addEventListener("pointerup", (event) => {
    if (touchStartX === null) return;
    const delta = event.clientX - touchStartX;
    touchStartX = null;
    if (Math.abs(delta) < 45) return;
    show(current + (delta < 0 ? 1 : -1));
    revealChrome();
  });
  window.addEventListener("mousemove", revealChrome, { passive: true });

  fit();
  show(fromHash());
  revealChrome();
})();
</script>
</body>
</html>
"""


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

    # Build a presentation-friendly copy for /pitch-deck on the deployed site.
    PUBLIC_DECK_DIR.mkdir(parents=True, exist_ok=True)
    PUBLIC_ASSETS.mkdir(parents=True, exist_ok=True)
    for asset in ASSETS.glob("*"):
        if asset.is_file():
            shutil.copy2(asset, PUBLIC_ASSETS / asset.name)
    presentation_slides = "".join(slides_html).replace(
        'src="pdf-assets/', 'src="/pitch-deck/pdf-assets/'
    )
    PUBLIC_HTML.write_text(
        PRESENTATION_TEMPLATE.replace("__SLIDES__", presentation_slides),
        encoding="utf-8",
    )
    print(f"Wrote {PUBLIC_HTML}")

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
    shutil.copy2(OUT_PDF, PUBLIC_DECK_DIR / OUT_PDF.name)
    shutil.copy2(PPTX, PUBLIC_DECK_DIR / PPTX.name)
    print(f"Copied downloadable deck files to {PUBLIC_DECK_DIR}")


if __name__ == "__main__":
    main()
