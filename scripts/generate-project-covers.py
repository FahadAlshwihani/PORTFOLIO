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
    ImageDraw.Draw(shadow).ellipse((160, 872, 1040, 926), fill=(0, 0, 0, 135))
    surface.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(30)))
    device = Image.new("RGBA", surface.size)
    draw = ImageDraw.Draw(device)
    left, top, width = (135, 292, 930) if style in ("window", "stack") else (154, 294, 892)
    height = round(width * photo.height / photo.width)
    right, bottom = left + width, top + height
    lip = 40 if style in ("window", "stack") else 23

    if style == "stack":
        for offset in (66, 36):
            panel = (left + offset, top - offset, right + offset, bottom - offset)
            draw.rounded_rectangle(panel, 22, fill="#24272e", outline=accent, width=2)
            draw.line((panel[0] + 24, panel[1] + 24, panel[2] - 24, panel[1] + 24), fill="#5e626c", width=2)
    if style == "monitor":
        draw.polygon([(515, bottom), (685, bottom), (710, 887), (490, 887)], fill="#383b46")
        draw.rounded_rectangle((375, 879, 825, 895), 8, fill="#676b77")

    frame = (left - 14, top - lip, right + 14, bottom + 15)
    draw.rounded_rectangle(frame, 23, fill="#101218", outline=accent, width=2)
    draw.line((left + 13, top - lip + 3, right - 13, top - lip + 3), fill="#737784", width=2)
    if style in ("window", "stack"):
        for i, color in enumerate((accent, "#626675", "#424653")):
            x = left + 12 + 17 * i
            draw.ellipse((x, top - 25, x + 8, top - 17), fill=color)
        draw.rounded_rectangle((485, top - 24, 715, top - 18), 3, fill="#343845")
    else:
        draw.ellipse((596, top - 16, 604, top - 8), fill="#494e61")
    device.alpha_composite(photo.resize((width, height), Image.Resampling.LANCZOS), (left, top))
    if style == "laptop":
        draw.polygon([(left - 13, bottom + 10), (right + 13, bottom + 10),
                      (1143, bottom + 49), (57, bottom + 49)], fill="#676b78")
        draw.rounded_rectangle((57, bottom + 47, 1143, bottom + 60), 6, fill="#333640")
        draw.rounded_rectangle((534, bottom + 13, 666, bottom + 20), 4, fill="#3a3d46")
    surface.alpha_composite(device)
    return surface


if __name__ == "__main__":
    DEST.mkdir(parents=True, exist_ok=True)
    for slug, (style, accent) in STYLES.items():
        with Image.open(MEDIA / slug / "preview.webp") as source:
            result = cover(source.convert("RGBA"), style, accent)
        result.save(DEST / f"{slug}.webp", quality=86, method=6)
