"""Check roster coverage and decode the entire local video library without an API key."""
import json
import subprocess
from collections import Counter
from pathlib import Path

import cv2
import numpy as np

APP = Path(__file__).resolve().parents[1]
LIBRARY = APP / "static/lawmakers"


def check_roster(people):
    ids = {f"{n:02}" for n in range(1, 31)}
    assert len(people) == len(ids) and {p["id"] for p in people} == ids
    prompts = (APP / "scripts/portrait-prompts.jsonl").read_text().splitlines()
    assert len(prompts) == len(ids) and {json.loads(p)["out"] for p in prompts} == {i + ".jpg" for i in ids}
    fields = ("age", "gender", "ethnicity")
    assert all(set(p) == {"id", "name", *fields} for p in people)
    assert len({tuple(p[k] for k in fields) for p in people}) == len(people)
    for key, count in zip(fields, (5, 10, 5)):
        values = Counter(p[key] for p in people)
        assert "prefer-not-to-say" not in values and set(values.values()) == {count}, values
    for key in ("age", "ethnicity"):
        pairs = Counter((p[key], p["gender"]) for p in people)
        assert len(pairs) == 18 and max(pairs.values()) <= 2, pairs


def check_clip(path, fps, count):
    result = subprocess.run(
        ["ffmpeg", "-hide_banner", "-xerror", "-i", str(path), "-an", "-f", "null", "-"],
        check=True, stderr=subprocess.PIPE, text=True
    )
    info = result.stderr.split("Stream mapping:")[0]
    assert "Video: h264" in info and "yuv420p" in info and "Audio:" not in info, path
    capture = cv2.VideoCapture(str(path))
    try:
        assert capture.get(cv2.CAP_PROP_FPS) == fps, path
        frames = []
        while True:
            ok, frame = capture.read()
            if not ok:
                break
            assert frame.shape == (640, 640, 3), path
            frames.append(cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY))
    finally:
        capture.release()
    assert len(frames) == count, path
    # These portrait loops ease back to the same pose at the seam. Allow
    # small differences from video compression, on an 8-bit luminance scale.
    seam = cv2.absdiff(frames[0], frames[-1]).mean()
    peak = max(cv2.absdiff(frames[0], frame).mean() for frame in frames)
    assert seam < 1 and peak > seam + 0.25, (path, seam, peak)
    return frames[0], seam


def main():
    people = json.loads((APP / "src/lib/lawmakers.json").read_text())
    check_roster(people)
    seams = []
    for person in people:
        folder = LIBRARY / person["id"]
        still = cv2.imread(str(folder / "portrait.jpg"), cv2.IMREAD_GRAYSCALE)
        assert still is not None and still.shape == (1024, 1024), folder
        for mode, fps, count in [("listening", 12, 48), ("speaking", 15, 38)]:
            first, seam = check_clip(folder / (mode + ".mp4"), fps, count)
            assert cv2.absdiff(cv2.resize(still, (640, 640)), first).mean() < 10, folder
            seams.append(seam)
    print(f"Validated {len(people)} profiles and {len(seams)} silent clips. "
          f"Maximum mean loop boundary difference: {np.max(seams):.2f}/255.")


if __name__ == "__main__":
    main()
