"""Inventory user-provided stickers by decoder, not suffix. Pillow only."""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image, ImageDraw, UnidentifiedImageError


def load_stickers(folder):
    found = []
    for file in sorted(folder.iterdir()):
        if not file.is_file():
            continue
        try:
            with Image.open(file) as image:
                rgba = image.convert("RGBA")
                found.append(({
                    "name": file.name, "format": image.format, "size": list(image.size),
                    "alpha": rgba.getextrema()[3][0] < 255, "frames": image.n_frames,
                    "bbox": rgba.getbbox(), "pixelSha": hashlib.sha256(rgba.tobytes()).hexdigest(),
                }, rgba))
        except UnidentifiedImageError:
            print("Skipped non-image:", file.name)
    return found


def inventory(folder, out):
    sources = load_stickers(folder)
    sheet = Image.new("RGB", (920, ((len(sources) + 3) // 4) * 244), "#25242e")
    draw = ImageDraw.Draw(sheet)
    for i, (info, image) in enumerate(sources):
        x, y = (i % 4) * 230, (i // 4) * 244
        tile = image.resize((222, 222), Image.Resampling.LANCZOS)
        sheet.paste(tile, (x + 4, y + 3), tile)
        draw.text((x + 10, y + 222), f"{i + 1:02d}   {info['size'][0]} x {info['size'][1]}", fill="white")
    out.mkdir(parents=True, exist_ok=True)
    sheet.save(out / "avatar-source-sheet.jpg", quality=93)
    (out / "avatar-source-inventory.json").write_text(
        json.dumps([info for info, _ in sources], ensure_ascii=False, indent=2), encoding="utf-8")
    for index in (1, 2, 3, 4, 5, 7, 9, 10, 12):
        crop = (135, 168, 380, 391)
        grid = sources[index - 1][1].crop(crop).resize((490, 446), Image.Resampling.LANCZOS)
        marks = Image.new("RGBA", grid.size)
        pen = ImageDraw.Draw(marks)
        for x in range(140, 380, 10):
            pos = (x - crop[0]) * 2
            pen.line((pos, 0, pos, 445), fill=(40, 80, 160, 105))
            pen.text((pos, 0), str(x), fill="white", stroke_width=1, stroke_fill="black")
        for y in range(170, 391, 10):
            pos = (y - crop[1]) * 2
            pen.line((0, pos, 489, pos), fill=(40, 80, 160, 105))
            pen.text((0, pos), str(y), fill="white", stroke_width=1, stroke_fill="black")
        Image.alpha_composite(grid, marks).save(out / f"registration-{index:02}.png")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("source", type=Path)
    parser.add_argument("review", type=Path)
    args = parser.parse_args()
    inventory(args.source, args.review)
