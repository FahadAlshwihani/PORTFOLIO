"""Derive the bounded avatar atlas and local review plates (Pillow, no uploads)."""
import argparse
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
from avatar_sources import load_stickers

CROP = (68, 64, 444, 440)
IRISES = [(213, 224, 16, 17), (307, 232, 16, 17)]
BROWS = [(182, 171, 241, 196), (283, 174, 340, 198)]
MOUTH = (174, 282, 342, 358)


def mask_rect(size, feather):
    mask = Image.new("L", size)
    ImageDraw.Draw(mask).rounded_rectangle(
        (feather * 2, feather * 2, size[0] - feather * 2 - 1, size[1] - feather * 2 - 1),
        radius=feather * 2, fill=255)
    return mask.filter(ImageFilter.GaussianBlur(feather))


def smooth_skin(image, cut, band=5, feather=2, forehead=False):
    """Local vertical skin interpolation for the outline behind movable lids/brows."""
    x0, y0, x1, y1 = cut
    patch = image.crop(cut)
    for x in range(x1 - x0):
        top = image.getpixel((x + x0, y0 - band))
        bottom = image.getpixel((x + x0, y1 + band))
        if forehead:
            # The adjacent agal/scarf is not a valid skin sample.
            top = tuple(round(c * .81) for c in bottom[:3]) + (bottom[3],)
        for y in range(y1-y0):
            t = y / (y1 - y0 - 1)
            patch.putpixel((x, y), tuple(round(a * (1-t) + b*t) for a, b in zip(top, bottom)))
    interior = Image.new("L", patch.size)
    ImageDraw.Draw(interior).rounded_rectangle(
        (2, 2, patch.width-3, patch.height-3), radius=7, fill=255)
    image.paste(patch, (x0, y0), interior.filter(ImageFilter.GaussianBlur(feather)))


def iris_sprite(image, params):
    x, y, rx, ry = params
    patch = Image.new("RGBA", (32, 34))
    for u in range(32):
        for v in range(34):
            i, j = (u-15.5)/16, (v-16.5)/17
            a = max(0, min(1, (1 - math.hypot(i, j)) * 13))
            if a:
                # The source lower rim is occluded by the lid: continue its own
                # radial color from the opposite side, not a synthetic iris hue.
                dy = j * ry
                if dy > 7:
                    dx = i * rx
                    sample = image.getpixel((round(x - dx), round(y - dy)))
                else:
                    sample = image.getpixel((round(x + i * rx), round(y + dy)))
                patch.putpixel((u, v), (*sample[:3], round(a * 255)))
    return patch


def brow_sprite(image, box, index):
    x0, y0, x1, y1 = box
    patch = image.crop(box)
    mask = Image.new("L", image.size)
    ImageDraw.Draw(mask).polygon(
        [(184,191),(190,181),(197,175),(214,174),(222,177),(238,177),(240,184),(234,191),(215,188),(199,186)]
        if index == 0 else
        [(285,186),(287,181),(301,179),(318,176),(328,177),(338,190),(331,192),(320,187),(302,190),(288,192)],
        fill=255)
    mask = mask.crop(box).filter(ImageFilter.GaussianBlur(1.4))
    for y in range(patch.height):
        for x in range(patch.width):
            r, g, b, _ = patch.getpixel((x, y))
            edge = min(1, x / 3, (patch.width-1-x) / 3, y / 3, (patch.height-1-y) / 3)
            alpha = max(0, min(1, (132 - r) / 42)) * edge * mask.getpixel((x, y)) / 255
            patch.putpixel((x, y), (r, g, b, round(alpha*255)))
    return patch


def prepare(source, target, review):
    sources = load_stickers(source)
    targets = [item for item in sources if item[0]["pixelSha"].startswith("acd75e264023e370")]
    if len(targets) != 1:
        raise ValueError("Original clean smile missing or changed; re-register before replacing.")
    original = targets[0][1]
    target.mkdir(parents=True, exist_ok=True)
    review.mkdir(parents=True, exist_ok=True)
    static = original.crop(CROP).resize((192, 192), Image.Resampling.LANCZOS)
    static.save(target / "avatar-home.webp", method=6, quality=92)
    base = original.copy()
    for i, cut in enumerate([(176, 201, 249, 249), (271, 206, 345, 256), (179, 172, 242, 197), (282, 174, 341, 200)]):
        smooth_skin(base, cut, forehead=i > 1)
    smooth_skin(base, (203, 300, 316, 332), band=7, feather=3)
    atlas = Image.new("RGBA", (384, 288))
    atlas.paste(base.crop(CROP).resize((240, 240), Image.Resampling.LANCZOS), (0, 0))
    for i in range(2):
        atlas.paste(iris_sprite(original, IRISES[i]), (240 + i * 34, 88))
        atlas.paste(brow_sprite(original, BROWS[i], i), (240, i * 28))
    # A feathered overlay includes the original lips and beard transition, not
    # merely the mouth interior. Source pixels remain registered to the base.
    mouth = original.crop(MOUTH)
    mouth.putalpha(mask_rect(mouth.size, 3))
    atlas.paste(mouth.resize((134, 61), Image.Resampling.LANCZOS), (240, 218))
    # Only the rounded interior/lower lip of #02, not the moustache, skin
    # silhouette, or jaw. This canonical resampling aligns cavity center and
    # edges; Canvas morphs the aperture instead of crossfading complete mouths.
    surprise = next(image for info, image in sources if info["pixelSha"].startswith("ab17e214f4e24478"))
    atlas.paste(surprise.crop((230, 320, 282, 363)).resize((64, 48), Image.Resampling.LANCZOS), (310, 128))
    # Skin-colored backing behind the narrowed mouth. Do not touch the nose,
    # moustache or beard outside this local cavity.
    skin = original.crop((189, 292, 325, 350))
    for j in range(skin.height):
        for i in range(skin.width):
            t = i / (skin.width - 1)
            # Sample undisturbed cheek tones and fall off in luminance toward
            # the chin. Sampling the same row at the jaw introduces scarf red.
            a, b = original.getpixel((199, 278)), original.getpixel((310, 278))
            mod = .99 - .15 * (j / (skin.height - 1)) + .025 * math.sin(math.pi*t)
            skin.putpixel((i,j), tuple(min(255, round((v*(1-t)+w*t)*mod)) for v,w in zip(a[:3],b[:3])) + (255,))
    mask = Image.new("L", skin.size)
    ImageDraw.Draw(mask).polygon([(9,6),(126,6),(128,17),(107,38),(82,54),(55,54),(28,38),(7,17)], fill=255)
    skin.putalpha(mask.filter(ImageFilter.GaussianBlur(4)))
    atlas.paste(skin.resize((128, 42), Image.Resampling.LANCZOS), (240, 176))
    atlas.save(target / "avatar-face.webp", method=6, lossless=True)
    atlas.save(review / "avatar-face-atlas.png")
    static.save(review / "avatar-selected-base.png")
    base.crop(CROP).save(review / "avatar-reconstructed-head.png")
    overlay = original.crop(CROP)
    draw = ImageDraw.Draw(overlay)
    for label, (x, y) in {
        "eye L": (213,224), "eye R": (307,232), "brow L": (207,180), "brow R": (306,183),
        "nose": (255,270), "lip L": (205,298), "lip R": (314,301), "jaw": (256,347),
        "chin": (254,371), "pivot": (255,261), "agal": (256,137), "shemagh": (258,100),
    }.items():
        x, y = x-CROP[0], y-CROP[1]
        draw.ellipse((x-3,y-3,x+3,y+3), fill="#85f0d8", outline="#14121b")
        draw.text((x+5,y-3), label, fill="white", stroke_width=2, stroke_fill="#14121b")
    overlay.save(review / "avatar-landmarks.png")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    for arg in ("source", "target", "review"):
        parser.add_argument(arg, type=Path)
    options = parser.parse_args()
    prepare(options.source, options.target, options.review)
