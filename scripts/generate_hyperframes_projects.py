#!/usr/bin/env python3
"""Build four HyperFrames projects: promo/workflow × local/YarnGPT voice."""

from __future__ import annotations

import json
import shutil
from pathlib import Path

from hf_common import (
    ROOT,
    VIDEO_PROJECTS,
    VOICEOVERS,
    copy_common_assets,
    make_index,
    pack,
    prepare_project_dirs,
    read_json,
)
from hf_promo_scenes import (
    FOREST as PROMO_FOREST,
    promo_s1,
    promo_s2,
    promo_s3,
    promo_s4,
    promo_s5,
)
from hf_workflow_scenes import (
    BG as WORKFLOW_BG,
    workflow_w1,
    workflow_w2,
    workflow_w3,
    workflow_w4,
    workflow_w5,
    workflow_w6,
    workflow_w7,
    workflow_w8,
)

HYPERFRAMES_CONFIG = {
    "$schema": "https://hyperframes.heygen.com/schema/hyperframes.json",
    "registry": "https://raw.githubusercontent.com/heygen-com/hyperframes/main/registry",
    "paths": {
        "blocks": "compositions",
        "components": "compositions/components",
        "assets": "assets",
    },
    "media": {"autoProxy": True},
    "authoringSkill": "hyperframes",
}


def write_scaffold(project_dir: Path, name: str, *, template_dir: Path | None = None) -> None:
    project_dir.mkdir(parents=True, exist_ok=True)
    for filename in ["AGENTS.md", "CLAUDE.md", "STORYLINES.md", "SPEC.md"]:
        source = (template_dir or project_dir) / filename
        target = project_dir / filename
        if source.exists() and source.resolve() != target.resolve():
            shutil.copy2(source, target)
    (project_dir / "hyperframes.json").write_text(
        json.dumps(HYPERFRAMES_CONFIG, indent=2) + "\n",
        encoding="utf-8",
    )
    (project_dir / "meta.json").write_text(
        json.dumps({"id": name, "name": name}, indent=2) + "\n",
        encoding="utf-8",
    )
    (project_dir / "package.json").write_text(
        json.dumps(
            {
                "name": name,
                "private": True,
                "type": "module",
                "scripts": {
                    "dev": "npx --yes hyperframes@0.10.46 preview",
                    "check": "npx --yes hyperframes@0.10.46 check",
                    "render": "npx --yes hyperframes@0.10.46 render",
                    "share": "npx --yes hyperframes@0.10.46 share",
                },
            },
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    compositions = project_dir / "compositions"
    if compositions.exists():
        for file in compositions.glob("*.html"):
            file.unlink()
    compositions.mkdir(parents=True, exist_ok=True)


def scene_timing(timing: dict, tail: float) -> tuple[list[dict], float]:
    lines = timing["lines"]
    root_duration = round(float(timing["total_duration_s"]) + tail, 3)
    starts = [round(float(line["start"]), 3) for line in lines]
    scenes = []
    for index, start in enumerate(starts):
        end = starts[index + 1] if index + 1 < len(starts) else root_duration
        scenes.append(
            {
                "index": index,
                "start": start,
                "duration": round(end - start, 3),
                "voice_start": round(float(lines[index]["start"]), 3),
                "voice_duration": round(float(lines[index]["duration"]), 3),
            }
        )
    return scenes, root_duration


def build_promo(provider: str, timing: dict) -> None:
    name = f"promo-{provider}"
    project = VIDEO_PROJECTS / name
    template = VIDEO_PROJECTS / "promo-local"
    write_scaffold(project, name, template_dir=template if provider != "local" else None)
    copy_common_assets(
        project,
        VOICEOVERS / provider,
        workflow=False,
    )

    scenes, root_duration = scene_timing(timing, tail=1.1)
    builders = [promo_s1, promo_s2, promo_s3, promo_s4, promo_s5]
    scene_specs = []
    for scene, builder in zip(scenes, builders):
        comp_id = f"promo-s{scene['index'] + 1}"
        html = builder(scene["duration"])
        (project / "compositions" / f"{comp_id}.html").write_text(html, encoding="utf-8")
        scene_specs.append(
            {
                "id": comp_id,
                "start": scene["start"],
                "duration": scene["duration"],
            }
        )

    voice_lines = [
        {
            "file": Path(line["file"]).name,
            "start": round(float(line["start"]), 3),
            "duration": round(float(line["duration"]), 3),
        }
        for line in timing["lines"]
    ]
    sfx_specs = [
        {
            "file": "whoosh.mp3",
            "start": round(max(0.0, scenes[1]["start"] - 0.18), 3),
            "duration": 0.6,
            "volume": 0.22,
        },
        {
            "file": "whoosh.mp3",
            "start": round(max(0.0, scenes[3]["start"] - 0.18), 3),
            "duration": 0.6,
            "volume": 0.20,
        },
    ]
    index_html = make_index(
        duration=root_duration,
        scene_specs=scene_specs,
        voice_lines=voice_lines,
        sfx_specs=sfx_specs,
        background=PROMO_FOREST,
    )
    (project / "index.html").write_text(index_html, encoding="utf-8")
    print(f"{name}: {root_duration:.3f}s, {len(scene_specs)} scenes, voice {timing['voice']} ({timing['provider']})")


def build_workflow(provider: str, timing: dict) -> None:
    name = f"workflow-{provider}"
    project = VIDEO_PROJECTS / name
    template = VIDEO_PROJECTS / "workflow-local"
    write_scaffold(project, name, template_dir=template if provider != "local" else None)
    copy_common_assets(
        project,
        VOICEOVERS / provider,
        workflow=True,
    )

    scenes, root_duration = scene_timing(timing, tail=1.0)
    builders = [
        workflow_w1,
        workflow_w2,
        workflow_w3,
        workflow_w4,
        workflow_w5,
        workflow_w6,
        workflow_w7,
        workflow_w8,
    ]
    scene_specs = []
    for scene, builder in zip(scenes, builders):
        comp_id = f"workflow-w{scene['index'] + 1}"
        html = builder(scene["duration"])
        (project / "compositions" / f"{comp_id}.html").write_text(html, encoding="utf-8")
        scene_specs.append(
            {
                "id": comp_id,
                "start": scene["start"],
                "duration": scene["duration"],
            }
        )

    voice_lines = [
        {
            "file": Path(line["file"]).name,
            "start": round(float(line["start"]), 3),
            "duration": round(float(line["duration"]), 3),
        }
        for line in timing["lines"]
    ]
    sfx_specs = [
        {
            "file": "click.mp3",
            "start": round(scenes[0]["start"] + scenes[0]["duration"] * 0.36, 3),
            "duration": 0.4,
            "volume": 0.28,
        },
        {
            "file": "click.mp3",
            "start": round(scenes[1]["start"] + scenes[1]["duration"] * 0.45, 3),
            "duration": 0.4,
            "volume": 0.28,
        },
        {
            "file": "click.mp3",
            "start": round(scenes[2]["start"] + scenes[2]["duration"] * 0.11, 3),
            "duration": 0.4,
            "volume": 0.26,
        },
        {
            "file": "whoosh.mp3",
            "start": round(max(0.0, scenes[3]["start"] - 0.18), 3),
            "duration": 0.6,
            "volume": 0.22,
        },
        {
            "file": "click.mp3",
            "start": round(scenes[5]["start"] + scenes[5]["duration"] * 0.61, 3),
            "duration": 0.4,
            "volume": 0.26,
        },
        {
            "file": "whoosh.mp3",
            "start": round(max(0.0, scenes[6]["start"] - 0.18), 3),
            "duration": 0.6,
            "volume": 0.20,
        },
    ]
    index_html = make_index(
        duration=root_duration,
        scene_specs=scene_specs,
        voice_lines=voice_lines,
        sfx_specs=sfx_specs,
        background=WORKFLOW_BG,
    )
    (project / "index.html").write_text(index_html, encoding="utf-8")
    print(f"{name}: {root_duration:.3f}s, {len(scene_specs)} scenes, voice {timing['voice']} ({timing['provider']})")


def main() -> None:
    prepare_project_dirs()
    timing = read_json(VOICEOVERS / "voice_timing.json")
    for provider in ["local", "yarngpt"]:
        build_promo(provider, timing[provider]["promo"])
        build_workflow(provider, timing[provider]["workflow"])


if __name__ == "__main__":
    main()
