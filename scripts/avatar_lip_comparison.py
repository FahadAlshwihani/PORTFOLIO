"""Compare source mouths against matched local browser captures; no new assets for runtime."""
import argparse
from pathlib import Path
from PIL import Image, ImageDraw
from avatar_sources import load_stickers

parser = argparse.ArgumentParser()
for name in ("sources", "phase122", "phase123", "review"):
    parser.add_argument(name, type=Path)
args = parser.parse_args()
sources = load_stickers(args.sources)
cases = (("neutral", 3), ("happy", 10), ("laughing", 1), ("angry", 5),
         ("surprised", 2), ("yawning", 2), ("sleeping", 3))
sheet = Image.new("RGB", (930, 90 + 248 * len(cases)), "#19131e")
pen = ImageDraw.Draw(sheet)
for i, title in enumerate(("Original source", "Phase 12.2", "Phase 12.3", "Corrected")):
    pen.text((12 + i*232, 15), title, fill="white")
pen.text((12, 43), "Source assets are references, not live poses; #02 and #03 are reused for the open and closed resting references.", fill="#cfc4d5")
for row, (pose, source) in enumerate(cases):
    y = 75 + 248*row
    pen.text((12,y), f"{pose.capitalize()} / source #{source:02}", fill="white")
    sticker = sources[source-1][1].crop((68, 64, 444, 440)).resize((320, 320), Image.Resampling.LANCZOS)
    original = Image.new("RGB", sticker.size, "#241c2e")
    original.paste(sticker, (0,0), sticker)
    center = 162 if source != 10 else 132
    top = 187 if source != 2 else 208
    sheet.paste(original.resize((101,101)), (12,y+19))
    sheet.paste(original.crop((center-53,top,center+53,top+64)).resize((196,118)), (12,y+123))
    for i, folder in enumerate((args.phase122,args.phase123,args.review), start=1):
        with Image.open(folder / f"expression-{pose}.jpg") as image:
            panel = image.crop((24,115,344,435))
            sheet.paste(panel.resize((101,101)), (12+i*232,y+19))
            sheet.paste(panel.crop((105,177,217,244)).resize((196,118)), (12+i*232,y+123))
sheet.save(args.review / "mouth-comparison.jpg", quality=94)
