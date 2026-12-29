"""Convert an ordered series of locally captured browser frames into a review GIF."""
import argparse
import json
from pathlib import Path
from PIL import Image

parser = argparse.ArgumentParser()
parser.add_argument("review", type=Path)
parser.add_argument("--series", nargs="+", default=["motion-frame"])
parser.add_argument("--crop", nargs=4, type=int, default=[28, 138, 309, 425])
parser.add_argument("--output", default="avatar-motion-preview.gif")
args = parser.parse_args()
frames = []
durations = []
for series in args.series:
    times = json.loads((args.review / f"{series}-times.json").read_text(encoding="utf-8"))
    for i in range(len(times)):
        path = args.review / f"{series}-{i:03d}.jpg"
        with Image.open(path) as image:
            frames.append(image.convert("RGB").crop(tuple(args.crop)))
    durations.extend([max(20, b - a) for a, b in zip(times, times[1:])] + [150])
if len(frames) < 2:
    parser.error("Expected at least two captured browser frames")
frames[0].save(args.review / args.output, save_all=True,
               append_images=frames[1:], duration=durations, loop=0, optimize=True)
