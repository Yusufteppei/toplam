"""Shared helpers for generating Toplam HyperFrames projects."""

from __future__ import annotations

import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
VIDEO_PROJECTS = ROOT / "video-projects"
CAPTURES = ROOT / "deliverables" / "captures"
VOICEOVERS = ROOT / "deliverables" / "voiceovers"

FONT_CSS = """
@font-face {
  font-family: 'Manrope';
  src: url('assets/fonts/manrope-latin-wght-normal.woff2') format('woff2');
  font-weight: 200 800;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: 'Newsreader';
  src: url('assets/fonts/newsreader-latin-400-normal.woff2') format('woff2');
  font-weight: 400;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: 'Newsreader';
  src: url('assets/fonts/newsreader-latin-600-normal.woff2') format('woff2');
  font-weight: 600;
  font-style: normal;
  font-display: swap;
}
"""


def read_json(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def pack(value: float) -> str:
    return f"{value:.3f}".rstrip("0").rstrip(".")


def scene_shell(
    composition_id: str,
    duration: float,
    css: str,
    markup: str,
    js: str,
    *,
    extra_root_attrs: str = "",
    font_css: str = FONT_CSS,
) -> str:
    return f"""<template>
<style>
{font_css}
* {{ box-sizing: border-box; margin: 0; padding: 0; }}
#root {{
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  font-family: 'Manrope', sans-serif;
  -webkit-font-smoothing: antialiased;
}}
{css}
</style>
<div id="root" data-composition-id="{composition_id}" data-width="1920" data-height="1080" {extra_root_attrs}>
{markup}
</div>
<script>
const D = {pack(duration)};
const at = (fraction) => +(D * fraction).toFixed(3);
const span = (fraction) => +Math.max(0.12, D * fraction).toFixed(3);
const tl = gsap.timeline({{ paused: true }});
{js}
window.__timelines = window.__timelines || {{}};
window.__timelines["{composition_id}"] = tl;
tl.seek(0);
</script>
</template>
"""


def make_index(
    *,
    duration: float,
    scene_specs: list[dict],
    voice_lines: list[dict],
    sfx_specs: list[dict],
    background: str = "#082D23",
) -> str:
    scene_hosts = []
    for scene in scene_specs:
        scene_hosts.append(
            f'      <div id="{scene["id"]}" class="clip scene-host" '
            f'data-composition-id="{scene["id"]}" '
            f'data-composition-src="compositions/{scene["id"]}.html" '
            f'data-start="{pack(scene["start"])}" data-duration="{pack(scene["duration"])}" '
            f'data-track-index="0" data-track-kind="graphics" '
            f'data-width="1920" data-height="1080"></div>'
        )

    audio_tags = []
    for idx, line in enumerate(voice_lines, start=1):
        audio_tags.append(
            f'      <audio id="vo-{idx}" class="clip" src="assets/voice/{line["file"]}" '
            f'data-start="{pack(line["start"])}" data-duration="{pack(line["duration"])}" '
            f'data-track-index="1" data-volume="1"></audio>'
        )
    for idx, sfx in enumerate(sfx_specs, start=1):
        audio_tags.append(
            f'      <audio id="sfx-{idx}" class="clip" src="assets/sfx/{sfx["file"]}" '
            f'data-start="{pack(sfx["start"])}" data-duration="{pack(sfx["duration"])}" '
            f'data-track-index="2" data-volume="{sfx.get("volume", 0.3)}"></audio>'
        )

    return f"""<!doctype html>
<html lang="en" data-resolution="landscape">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <script src="assets/vendor/gsap.min.js"></script>
    <style>
      html, body {{
        margin: 0;
        width: 1920px;
        height: 1080px;
        overflow: hidden;
        background: {background};
      }}
      #root {{
        position: relative;
        width: 100%;
        height: 100%;
        overflow: hidden;
        background: {background};
      }}
      .scene-host {{
        width: 1920px;
        height: 1080px;
      }}
    </style>
  </head>
  <body>
    <div
      id="root"
      data-composition-id="main"
      data-start="0"
      data-duration="{pack(duration)}"
      data-width="1920"
      data-height="1080"
    >
{chr(10).join(scene_hosts)}
{chr(10).join(audio_tags)}
    </div>
    <script>
      window.__timelines = window.__timelines || {{}};
      window.__timelines["main"] = gsap.timeline({{ paused: true }});
    </script>
  </body>
</html>
"""


def prepare_project_dirs() -> None:
    for project in ["promo-local", "workflow-local"]:
        target = VIDEO_PROJECTS / project
        target.mkdir(parents=True, exist_ok=True)
        (target / "assets" / "vendor").mkdir(parents=True, exist_ok=True)


def copy_common_assets(project_dir: Path, voice_dir: Path, *, workflow: bool) -> None:
    fonts_dir = project_dir / "assets" / "fonts"
    captures_dir = project_dir / "assets" / "captures"
    voice_target = project_dir / "assets" / "voice"
    sfx_target = project_dir / "assets" / "sfx"
    vendor_target = project_dir / "assets" / "vendor"
    for folder in [
        fonts_dir,
        captures_dir,
        voice_target,
        sfx_target,
        vendor_target,
    ]:
        folder.mkdir(parents=True, exist_ok=True)

    def copy_asset(source: Path, target: Path) -> None:
        if source.resolve() == target.resolve():
            return
        shutil.copy2(source, target)

    copy_asset(
        ROOT / "node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
        fonts_dir / "manrope-latin-wght-normal.woff2",
    )
    copy_asset(
        ROOT / "node_modules/@fontsource/newsreader/files/newsreader-latin-400-normal.woff2",
        fonts_dir / "newsreader-latin-400-normal.woff2",
    )
    copy_asset(
        ROOT / "node_modules/@fontsource/newsreader/files/newsreader-latin-600-normal.woff2",
        fonts_dir / "newsreader-latin-600-normal.woff2",
    )
    copy_asset(
        VIDEO_PROJECTS / "promo-local" / "assets" / "vendor" / "gsap.min.js",
        vendor_target / "gsap.min.js",
    )
    copy_asset(
        VIDEO_PROJECTS / "promo-local" / ".media" / "audio" / "sfx" / "sfx_001.mp3",
        sfx_target / "click.mp3",
    )
    copy_asset(
        VIDEO_PROJECTS / "promo-local" / ".media" / "audio" / "sfx" / "sfx_002.mp3",
        sfx_target / "whoosh.mp3",
    )
    copy_asset(ROOT / "public" / "favicon.svg", project_dir / "assets" / "logo-mark.svg")

    for name in [
        "admin-overview-dark-1920.png",
        "admin-overview-light-1920.png",
        "admin-context-dark-1920.png",
        "facility-overview-dark-1920.png",
        "facility-encounter-dark-1920.png",
        "facility-encounter-light-1920.png",
        "facility-ocr-dark-1920.png",
        "landing-dark-1920.png",
        "why-icd11-dark-1920.png",
    ]:
        copy_asset(CAPTURES / name, captures_dir / name)

    copy_asset(
        ROOT / "public" / "toplam-sample-register.png",
        project_dir / "assets" / "sample-register.png",
    )

    for voice_file in voice_dir.glob("*.wav"):
        copy_asset(voice_file, voice_target / voice_file.name)
