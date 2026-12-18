#!/usr/bin/env python3
"""Generate local Supertonic and YarnGPT male voiceovers for the Toplam videos."""

from __future__ import annotations

import argparse
import json
import os
import subprocess
import time
import urllib.error
import urllib.request
import uuid
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parent.parent
SCRIPTS_PATH = ROOT / "deliverables" / "voiceovers" / "voice_scripts.json"
OUT_ROOT = ROOT / "deliverables" / "voiceovers"
HABERJI_ENV = Path("/home/zaid/Desktop/Haberji/.env")


def load_env(path: Path) -> dict[str, str]:
    values: dict[str, str] = {}
    if not path.is_file():
        return values
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        values[key.strip()] = value.strip().strip('"').strip("'")
    return values


def run_ffmpeg(args: list[str]) -> None:
    result = subprocess.run(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", *args],
        capture_output=True,
        text=True,
    )
    if result.returncode != 0:
        raise RuntimeError(result.stderr.strip() or "ffmpeg failed")


def normalize_wav(source: Path, target: Path) -> None:
    run_ffmpeg(
        [
            "-i",
            str(source),
            "-ac",
            "1",
            "-ar",
            "48000",
            "-c:a",
            "pcm_s16le",
            str(target),
        ]
    )


def read_audio(path: Path) -> tuple[np.ndarray, int]:
    data, rate = sf.read(path, dtype="float32", always_2d=False)
    if data.ndim > 1:
        data = data.mean(axis=1)
    if rate != 48000:
        target = path.with_suffix(".48k.wav")
        normalize_wav(path, target)
        data, rate = sf.read(target, dtype="float32", always_2d=False)
        target.unlink(missing_ok=True)
    return data, rate


def write_combined(parts: list[Path], target_wav: Path, pause_s: float = 0.42) -> list[dict]:
    timeline: list[dict] = []
    cursor = 0.0
    chunks: list[np.ndarray] = []
    sample_rate = 48000
    silence = np.zeros(int(sample_rate * pause_s), dtype=np.float32)
    for index, part in enumerate(parts):
        data, rate = read_audio(part)
        sample_rate = rate
        duration = len(data) / rate
        timeline.append(
            {
                "file": str(part.relative_to(ROOT)),
                "start": round(cursor, 3),
                "duration": round(duration, 3),
                "end": round(cursor + duration, 3),
            }
        )
        chunks.append(data)
        cursor += duration
        if index < len(parts) - 1:
            chunks.append(silence)
            cursor += pause_s
    combined = np.concatenate(chunks) if chunks else np.zeros(1, dtype=np.float32)
    target_wav.parent.mkdir(parents=True, exist_ok=True)
    sf.write(target_wav, combined, sample_rate, subtype="PCM_16")
    run_ffmpeg(
        [
            "-i",
            str(target_wav),
            "-codec:a",
            "libmp3lame",
            "-b:a",
            "160k",
            str(target_wav.with_suffix(".mp3")),
        ]
    )
    return timeline


def synthesize_supertonic(video_key: str, video: dict, out_dir: Path) -> dict:
    from supertonic import TTS

    model_dir = Path(
        os.environ.get("SUPERTONIC_MODEL_DIR", str(Path.home() / ".cache" / "supertonic3"))
    )
    tts = TTS(
        model="supertonic-3",
        model_dir=model_dir,
        auto_download=not model_dir.exists(),
    )
    voice_name = video["localVoice"]
    style = tts.get_voice_style(voice_name=voice_name)
    out_dir.mkdir(parents=True, exist_ok=True)
    parts: list[Path] = []
    for line in video["lines"]:
        target = out_dir / f"{video_key}_{line['id']}.wav"
        wav, _ = tts.synthesize(
            line["audioText"],
            voice_style=style,
            total_steps=10,
            speed=1.02,
            lang="en",
        )
        tts.save_audio(wav, str(target))
        normalize_wav(target, target.with_suffix(".norm.wav"))
        target.with_suffix(".norm.wav").replace(target)
        parts.append(target)
    combined_wav = out_dir / f"{video_key}_full.wav"
    timeline = write_combined(parts, combined_wav)
    return {
        "provider": "local-supertonic-3",
        "voice": voice_name,
        "voice_gender": "male",
        "full_audio": str(combined_wav.relative_to(ROOT)),
        "full_mp3": str(combined_wav.with_suffix(".mp3").relative_to(ROOT)),
        "lines": timeline,
        "total_duration_s": timeline[-1]["end"] if timeline else 0,
    }


def http_json(
    url: str,
    *,
    method: str = "GET",
    headers: dict[str, str] | None = None,
    payload: dict | None = None,
    timeout: float = 90.0,
):
    body = json.dumps(payload).encode("utf-8") if payload is not None else None
    request_headers = dict(headers or {})
    if body is not None:
        request_headers.setdefault("Content-Type", "application/json")
    request = urllib.request.Request(url, data=body, headers=request_headers, method=method)
    with urllib.request.urlopen(request, timeout=timeout) as response:
        content_type = response.headers.get("Content-Type", "")
        data = response.read()
        if content_type.startswith("audio/"):
            return {"audio": data, "content_type": content_type}
        return json.loads(data.decode("utf-8")) if data else {}


def synthesize_yarngpt_line(
    text: str,
    voice: str,
    key: str,
    base_url: str,
    target: Path,
) -> None:
    idempotency_key = str(uuid.uuid5(uuid.NAMESPACE_URL, f"toplam:yarngpt:{voice}:{text}"))
    headers = {
        "Authorization": f"Bearer {key}",
        "Idempotency-Key": idempotency_key,
    }
    payload = {"text": text, "voice": voice, "output_format": "mp3"}
    response = http_json(
        f"{base_url}/api/v1/tts",
        method="POST",
        headers=headers,
        payload=payload,
        timeout=60,
    )
    audio = response.get("audio") if isinstance(response, dict) else None
    if audio is None:
        job_id = response.get("job_id")
        audio_url = response.get("audio_url")
        deadline = time.monotonic() + 75
        while not audio_url and job_id and time.monotonic() < deadline:
            time.sleep(1.2)
            status = http_json(
                f"{base_url}/api/v1/status/{job_id}",
                headers={"Authorization": f"Bearer {key}"},
                timeout=30,
            )
            state = str(status.get("status", "")).lower()
            if state == "completed":
                audio_url = status.get("audio_url")
                break
            if state == "failed":
                raise RuntimeError(status.get("user_message") or status.get("message") or "YarnGPT failed")
        if not audio_url:
            raise RuntimeError("YarnGPT did not return audio.")
        req = urllib.request.Request(audio_url)
        with urllib.request.urlopen(req, timeout=90) as download:
            audio = download.read()
    raw_mp3 = target.with_suffix(".raw.mp3")
    raw_mp3.write_bytes(audio)
    normalize_wav(raw_mp3, target)
    raw_mp3.unlink(missing_ok=True)


def synthesize_yarngpt(video_key: str, video: dict, out_dir: Path) -> dict:
    env = load_env(HABERJI_ENV)
    key = env.get("YARNGPT_API_KEY", os.environ.get("YARNGPT_API_KEY", "")).strip()
    base_url = env.get("YARNGPT_BASE_URL", "https://api.yarngpt.ai").rstrip("/")
    if not key:
        raise RuntimeError("YARNGPT_API_KEY is not configured.")
    voice = video["yarngptVoice"]
    out_dir.mkdir(parents=True, exist_ok=True)
    parts: list[Path] = []
    for line in video["lines"]:
        target = out_dir / f"{video_key}_{line['id']}.wav"
        synthesize_yarngpt_line(
            line["audioText"],
            voice,
            key,
            base_url,
            target,
        )
        parts.append(target)
    combined_wav = out_dir / f"{video_key}_full.wav"
    timeline = write_combined(parts, combined_wav)
    return {
        "provider": "yarngpt",
        "voice": voice,
        "voice_gender": "male",
        "full_audio": str(combined_wav.relative_to(ROOT)),
        "full_mp3": str(combined_wav.with_suffix(".mp3").relative_to(ROOT)),
        "lines": timeline,
        "total_duration_s": timeline[-1]["end"] if timeline else 0,
    }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--provider",
        choices=["local", "yarngpt", "all"],
        default="all",
    )
    args = parser.parse_args()
    scripts = json.loads(SCRIPTS_PATH.read_text(encoding="utf-8"))
    timing_path = OUT_ROOT / "voice_timing.json"
    timing = json.loads(timing_path.read_text(encoding="utf-8")) if timing_path.is_file() else {}

    for provider in ["local", "yarngpt"]:
        if args.provider not in {provider, "all"}:
            continue
        output = {}
        out_dir = OUT_ROOT / provider
        for video_key, video in scripts.items():
            print(f"Generating {provider} voiceover for {video_key}…", flush=True)
            result = (
                synthesize_supertonic(video_key, video, out_dir)
                if provider == "local"
                else synthesize_yarngpt(video_key, video, out_dir)
            )
            output[video_key] = result
            print(
                f"  {video_key}: {result['total_duration_s']:.1f}s via {result['provider']} ({result['voice']})",
                flush=True,
            )
        timing[provider] = output
        timing_path.write_text(json.dumps(timing, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
