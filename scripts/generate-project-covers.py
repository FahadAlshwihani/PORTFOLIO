"""Build transparent showcase covers from approved previews. Requires Pillow."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
MEDIA = ROOT / "src/assets/images/projects"
DEST = ROOT / "src/assets/project-showcase"
SIZE = 1200
ACCENTS = {
    "aarc": "#739cb2", "shahm-law": "#b0926d", "kneeguide": "#62b7af",
    "tripsplit": "#66baa1", "dorina-pro": "#9bb75f", "student-results": "#aa89c9",
    "terhal": "#cb9a70", "oqol": "#73c0aa", "codeduo": "#9185d1", "social": "#9f8ae5",
}


def cover(photo, accent):
    surface = Image.new("RGBA", (SIZE, SIZE))
    shadow = Image.new("RGBA", surface.size)
    ImageDraw.Draw(shadow).ellipse((160, 842, 1040, 893), fill=(0, 0, 0, 120))
    surface.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(26)))
    device = Image.new("RGBA", surface.size)
    draw = ImageDraw.Draw(device)
    left, top, width, height = 154, 294, 892, 502
    right, bottom = left + width, top + height
    lip = 14
    frame = (left - 8, top - lip, right + 8, bottom + 9)
    draw.rounded_rectangle((frame[0] - 3, frame[1] - 3, frame[2] + 3, frame[3] + 3),
                           16, fill="#222632")
    draw.rounded_rectangle(frame, 13, fill="#11131a", outline=accent, width=1)
    draw.line((left + 10, top - lip + 2, right - 10, top - lip + 2), fill="#808694", width=1)
    draw.ellipse((598, top - 10, 602, top - 6), fill="#494e61")
    photo.thumbnail((width, height), Image.Resampling.LANCZOS)
    device.alpha_composite(photo, (left + (width-photo.width)//2, top + (height-photo.height)//2))
    for row in range(32):
        amount = row / 31
        edge = round(left - 9 - 78 * amount)
        tone = round(62 + 63 * amount)
        draw.line((edge, bottom + 7 + row, SIZE - edge, bottom + 7 + row),
                  fill=(tone, tone + 4, tone + 13))
    draw.rounded_rectangle((67, bottom + 37, 1133, bottom + 46), 4, fill="#363b48")
    draw.line((79, bottom + 38, 1121, bottom + 38), fill="#969aa5")
    draw.rounded_rectangle((535, bottom + 9, 665, bottom + 15), 3, fill="#343945")
    surface.alpha_composite(device)
    # Trim the old square's dead space so CSS and Canvas fit the entire product.
    return surface.crop((28, 197, 1172, 966))


if __name__ == "__main__":
    DEST.mkdir(parents=True, exist_ok=True)
    for slug, accent in ACCENTS.items():
        with Image.open(MEDIA / slug / "preview.webp") as source:
            # Every approved preview is 16:9. Use one physical display and
            # one photographic anchor; retain each preview and accent intact.
            result = cover(source.convert("RGBA"), accent)
        result.save(DEST / f"{slug}.webp", quality=86, method=6)
