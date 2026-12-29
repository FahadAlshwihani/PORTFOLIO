"""Build review sheets from local Chromium screenshots, not simulated frames."""
import argparse
from pathlib import Path
from PIL import Image, ImageDraw

parser = argparse.ArgumentParser()
parser.add_argument("review", type=Path)
parser.add_argument("--baseline", type=Path, help="Previous browser captures with the same lab framing")
args = parser.parse_args()
root = args.review
names = "neutral happy laughing angry thinking focused surprised bored drowsy yawning sleeping waking wink".split()
sheet = Image.new("RGB", (1256, 4 * 160), "#18121e")
pen = ImageDraw.Draw(sheet)
for i, name in enumerate(names):
    x, y = (i % 4) * 314, (i // 4) * 160
    with Image.open(root / f"expression-{name}.jpg") as src:
        for j, origin in enumerate((24, 356)):
            crop = src.crop((origin, 115, origin+320, 435)).resize((116,116), Image.Resampling.LANCZOS)
            sheet.paste(crop, (x+8+119*j, y+28))
        sheet.paste(src.crop((688, 115, 748, 175)), (x+243, y+34))
        sheet.paste(src.crop((758, 115, 806, 163)), (x+249, y+92))
    pen.text((x+12, y+8), name.capitalize(), fill="white")
sheet.save(root / "expression-contact-sheet.jpg", quality=94)

if args.baseline:
    changed = "neutral happy thinking focused surprised bored yawning".split()
    sheet = Image.new("RGB", (7 * 146, 348), "#18121e")
    pen = ImageDraw.Draw(sheet)
    for i, name in enumerate(changed):
        pen.text((i*146 + 10, 6), name.capitalize(), fill="white")
        for j, folder in enumerate((args.baseline, root)):
            with Image.open(folder / f"expression-{name}.jpg") as src:
                crop = src.crop((24, 115, 344, 435)).resize((139, 139), Image.Resampling.LANCZOS)
                sheet.paste(crop, (i*146 + 3, j*163 + 24))
            pen.text((i*146 + 10, j*163 + 166), f"Phase 12.{2+j}", fill="white")
    sheet.save(root / "expression-comparison.jpg", quality=94)

poses = "neutral left right up down upper-left upper-right lower-left lower-right".split()
def silhouette_size(image):
    # Compare low-compression screenshot pixels against the flat dark lab
    # swatch. Ignore isolated JPEG noise at the contour.
    rgb = image.crop((24, 115, 344, 435)).convert("RGB")
    bg = rgb.getpixel((1, 1))
    mask = [(x,y) for y in range(320) for x in range(320)
            if sum(abs(a-b) for a,b in zip(rgb.getpixel((x,y)),bg)) > 75]
    rows = {}
    cols = {}
    for x,y in mask:
        rows[y] = rows.get(y, 0) + 1
        cols[x] = cols.get(x, 0) + 1
    xs = [x for x,c in cols.items() if c >= 12]
    ys = [y for y,c in rows.items() if c >= 12]
    return max(xs)-min(xs)+1, max(ys)-min(ys)+1

if all((root / f"{stage}-{pose}.jpg").exists() for stage in ('before','after') for pose in poses):
    sheet = Image.new("RGB", (9*112, 2*147+20), "#18121e")
    pen = ImageDraw.Draw(sheet)
    for i, pose in enumerate(poses):
        pen.text((i*112+7, 3), pose, fill="white")
        for j, stage in enumerate(("before", "after")):
            with Image.open(root / f"{stage}-{pose}.jpg") as src:
                sheet.paste(src.crop((24,115,344,435)).resize((110,110)), (i*112, j*147+21))
                print(stage, pose, silhouette_size(src))
            pen.text((i*112+6,j*147+133), stage, fill="white")
    sheet.save(root / "head-comparison.jpg", quality=94)
