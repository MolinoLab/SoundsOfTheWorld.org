"""Download the archive's SoundCloud tracks into public/audio/{slug}.mp3.

Uses yt-dlp. Prefers permalink when present, otherwise the numeric track id.
Safe to re-run: existing files are skipped.
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / "public" / "data" / "sounds.json"
OUT = ROOT / "public" / "audio"


def source_url(sound: dict) -> str:
    permalink = sound.get("permalink")
    if isinstance(permalink, str) and permalink.startswith("http"):
        return permalink
    audio_id = sound.get("audioId")
    if audio_id:
        return f"https://api.soundcloud.com/tracks/{audio_id}"
    raise SystemExit(f"{sound.get('slug')}: no permalink or audioId")


def main() -> None:
    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    OUT.mkdir(parents=True, exist_ok=True)
    failed: list[str] = []
    for sound in catalog["sounds"]:
        slug = sound["slug"]
        dest = OUT / f"{slug}.mp3"
        if dest.exists() and dest.stat().st_size > 1000:
            print(f"skip {slug}")
            continue
        url = source_url(sound)
        print(f"fetch {slug} <- {url}")
        result = subprocess.run(
            [
                sys.executable,
                "-m",
                "yt_dlp",
                "-x",
                "--audio-format",
                "mp3",
                "--audio-quality",
                "0",
                "--no-playlist",
                "-o",
                str(OUT / f"{slug}.%(ext)s"),
                url,
            ],
            cwd=ROOT,
        )
        if result.returncode != 0 or not dest.exists():
            failed.append(slug)
    if failed:
        print("FAILED:", ", ".join(failed))
        raise SystemExit(1)
    print("ok", len(catalog["sounds"]), "tracks")


if __name__ == "__main__":
    main()
