#!/usr/bin/env python3
"""Create Mahjong operation calls with the same Mandarin system voice."""
from pathlib import Path
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "tabletalk-app" / "assets" / "mahjong"
CALLS = {
    "peng": "碰",
    "minggang": "明杠",
    "angang": "暗杠",
    "bugang": "补杠",
    "hu": "胡",
    "pass": "过",
}

with tempfile.TemporaryDirectory(prefix="tabletalk-actions-") as temporary:
    temporary = Path(temporary)
    for name, text in CALLS.items():
        source = temporary / f"{name}.aiff"
        target = OUT / f"action-{name}.wav"
        subprocess.run(["say", "-v", "Tingting", "-o", str(source), text], check=True)
        subprocess.run([
            "ffmpeg", "-y", "-v", "error", "-i", str(source),
            "-ar", "24000", "-ac", "1",
            "-af", "loudnorm=I=-18:TP=-2:LRA=7,apad=pad_dur=0.12",
            str(target),
        ], check=True)
        print(target)
