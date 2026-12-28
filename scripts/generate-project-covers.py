"""Build transparent showcase covers from approved previews. Requires Pillow."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
MEDIA = ROOT / "src/assets/images/projects"
DEST = ROOT / "src/assets/project-showcase"
SIZE = 1200
STYLES = {
    "aarc": ("laptop", "#739cb2"),
    "shahm-law": ("window", "#b0926d"),
    "kneeguide": ("monitor", "#62b7af"),
    "tripsplit": ("stack", "#66baa1"),
    "dorina-pro": ("laptop", "#9bb75f"),
    "student-results": ("stack", "#aa89c9"),
    "terhal": ("window", "#cb9a70"),
    "oqol": ("monitor", "#73c0aa"),
    "codeduo": ("laptop", "#9185d1"),
    "social": ("stack", "#9f8ae5"),
}


def cover(photo, style, accent):
    surface = Image.new("RGBA", (SIZE, SIZE))
    shadow = Image.new("RGBA", surface.size)
    ImageDraw.Draw(shadow).ellipse((160, 842, 1040, 893), fill=(0, 0, 0, 120))
    surface.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(26)))
    device = Image.new("RGBA", surface.size)
    draw = ImageDraw.Draw(device)
    left, top, width = (135, 292, 930) if style in ("window", "stack") else (154, 294, 892)
    height = round(width * photo.height / photo.width)
    right, bottom = left + width, top + height
    lip = 34 if style in ("window", "stack") else 14

    if style == "stack":
        for offset in (66, 36):
            panel = (left + offset, top - offset, right + offset, bottom - offset)
            draw.rounded_rectangle(panel, 16, fill="#24272e", outline=accent, width=1)
    if style == "monitor":
        draw.polygon([(548, bottom), (652, bottom), (675, bottom + 62), (525, bottom + 62)], fill="#353945")
        draw.rounded_rectangle((457, bottom + 60, 743, bottom + 68), 4, fill="#555a68")

    frame = (left - 8, top - lip, right + 8, bottom + 9)
    draw.rounded_rectangle((frame[0] - 3, frame[1] - 3, frame[2] + 3, frame[3] + 3),
                           16, fill="#222632")
    draw.rounded_rectangle(frame, 13, fill="#11131a", outline=accent, width=1)
    draw.line((left + 10, top - lip + 2, right - 10, top - lip + 2), fill="#808694", width=1)
    if style in ("window", "stack"):
        for i, color in enumerate((accent, "#626675", "#424653")):
            x = left + 12 + 17 * i
            draw.ellipse((x, top - 20, x + 6, top - 14), fill=color)
        draw.rounded_rectangle((485, top - 21, 715, top - 13), 4, fill="#343845")
    else:
        draw.ellipse((598, top - 10, 602, top - 6), fill="#494e61")
    device.alpha_composite(photo.resize((width, height), Image.Resampling.LANCZOS), (left, top))
    if style == "laptop":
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
    for slug, (style, accent) in STYLES.items():
        with Image.open(MEDIA / slug / "preview.webp") as source:
            result = cover(source.convert("RGBA"), style, accent)
        result.save(DEST / f"{slug}.webp", quality=86, method=6)
