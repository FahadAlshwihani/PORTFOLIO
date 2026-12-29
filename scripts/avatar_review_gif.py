"""Convert an ordered series of locally captured browser frames into a review GIF."""
import argparse
import json
from pathlib import Path
from PIL import Image

parser = argparse.ArgumentParser()
parser.add_argument("review", type=Path)
args = parser.parse_args()
frames = []
times = json.loads((args.review / "motion-frame-times.json").read_text(encoding="utf-8"))
for i in range(len(times)):
    path = args.review / f"motion-frame-{i:03d}.jpg"
    with Image.open(path) as image:
        frames.append(image.convert("RGB").crop((28, 138, 309, 425)).resize((281, 287)))
if len(frames) < 2:
    parser.error("Expected at least two captured browser frames")
durations = [max(20, b - a) for a, b in zip(times, times[1:])] + [100]
frames[0].save(args.review / "avatar-motion-preview.gif", save_all=True,
               append_images=frames[1:], duration=durations, loop=0, optimize=True)
