"""Derive the bounded avatar atlas and local review plates (Pillow, no uploads)."""
import argparse
import math
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
from avatar_sources import load_stickers

CROP = (68, 64, 444, 440)
IRISES = [(213, 224, 16, 17), (307, 232, 16, 17)]
BROWS = [(182, 171, 241, 196), (283, 174, 340, 198)]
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
    atlas = Image.new("RGBA", (384, 352))
    for i in range(2):
        atlas.paste(iris_sprite(original, IRISES[i]), (240 + i * 34, 88))
        atlas.paste(brow_sprite(original, BROWS[i], i), (240, i * 28))
    # Only the inner smile and relaxed lip textures are sampled. No source
    # jaw contour or expression-specific cheeks are painted over the base.
    atlas.paste(original.crop((218, 298, 297, 330)).resize((104, 42), Image.Resampling.LANCZOS), (240, 218))
    surprise = next(image for info, image in sources if info["pixelSha"].startswith("ab17e214f4e24478"))
    # Source #02 cavity plus its lip rim, traced outside the lower lip but
    # inside the moustache and cheeks. Keep baked lighting, not a vector rim.
    cavity_box = (224, 312, 287, 367)
    cavity = surprise.crop(cavity_box)
    rim_mask = Image.new("L", surprise.size)
    ImageDraw.Draw(rim_mask).polygon([(238,315),(249,312),(263,313),(273,319),(280,331),
                                    (283,345),(278,356),(269,363),(255,365),
                                    (242,362),(233,356),(229,346),(230,331)], fill=255)
    cavity.putalpha(rim_mask.crop(cavity_box).filter(ImageFilter.GaussianBlur(2.2)))
    atlas.paste(cavity.resize((64, 56), Image.Resampling.LANCZOS), (310, 128))
    closed = next(image for info, image in sources if info["pixelSha"].startswith("f75ae02db90b9d5b"))
    # Register the soft tissue around the closed seam, not just the dark
    # contact edge. Straighten #03's downturned corners before sampling;
    # exclude the moustache above and the start of the beard below.
    lip = Image.new("RGBA", (68, 24))
    for i in range(lip.width):
        u = 2 * (i + .5) / lip.width - 1
        taper = (1 - u*u)**.62
        for j in range(lip.height):
            v = (j + .5 - 7) / 17
            edge = min(1, (1 - abs(u)) * 5, (v + .4*taper) * 11, (taper - v) * 3.7)
            if edge <= 0:
                continue
            sx = round(256 + u * 37)
            sy = round(319 + u*u*10 + v * 14)
            pixel = closed.getpixel((sx, sy))
            # The very top of #03 can overlap the moustache. Use only skin
            # and lip pixels, with a feathered mask at that attachment.
            matte = min(1, max(0, (pixel[0] - 90) / 35))
            lip.putpixel((i, j), (*pixel[:3], round(238 * edge * matte)))
    # Transparent gutter above the adjacent smile swatch prevents bilinear
    # sampling of its dark first row on the bottom of the closed lip.
    atlas.paste(lip, (240, 192))
    # Remove the smile below the moustache before drawing any new expression.
    # This holds the chin, sideburns, and outer cheeks in the original position.
    region = (189, 288, 325, 348)
    skin = original.crop(region)
    for j in range(skin.height):
        for i in range(skin.width):
            t = i / (skin.width - 1)
            # Sample undisturbed cheek tones and fall off in luminance toward
            # the chin. Sampling the same row at the jaw introduces scarf red.
            a, b = original.getpixel((199, 278)), original.getpixel((310, 278))
            mod = .98 - .12 * (j / (skin.height - 1)) + .045 * math.sin(math.pi*t)
            skin.putpixel((i,j), tuple(min(255, round((v*(1-t)+w*t)*mod)) for v,w in zip(a[:3],b[:3])) + (255,))
    mask = Image.new("L", skin.size)
    ImageDraw.Draw(mask).polygon([(10,7),(23,5),(76,8),(122,9),(128,18),(108,39),(83,55),(54,55),(28,41),(8,19)], fill=255)
    base.paste(skin, region[:2], mask.filter(ImageFilter.GaussianBlur(3.2)))
    # Reapply just the original moustache shape (dark source pixels inside
    # its hand-traced upper/lower bounds); not the old smile/teeth below it.
    whiskers = original.crop((194, 279, 317, 307))
    matte = Image.new("L", original.size)
    ImageDraw.Draw(matte).polygon([(194,293),(202,286),(222,281),(243,282),(255,285),
                                   (270,284),(298,286),(314,296),(317,302),(310,306),
                                   (291,301),(266,302),(245,301),(225,297),(209,296),(197,298)], fill=255)
    matte = matte.crop((194, 279, 317, 307)).filter(ImageFilter.GaussianBlur(1.1))
    for j in range(whiskers.height):
        for i in range(whiskers.width):
            r,g,b,_ = whiskers.getpixel((i,j))
            a = matte.getpixel((i,j)) * max(0, min(1, (133-r)/46))
            whiskers.putpixel((i,j),(r,g,b,round(a)))
    base.paste(whiskers, (194, 279), whiskers)
    # One jaw-depth accent for the open round poses. Move real cheek/chin/
    # central beard shading internally, pinning the sides and bottom to #01.
    # This does not project new silhouette geometry or repaint the moustache.
    jaw_box = (204, 320, 307, 379)
    jaw = base.crop(jaw_box)
    for j in range(jaw.height):
        for i in range(jaw.width):
            dx = min(1, abs(i - jaw.width / 2) / (jaw.width / 2))
            v = j / (jaw.height - 1)
            shift = 8 * (1 - dx**2) * math.sin(math.pi * v)**1.35
            jaw.putpixel((i,j), base.getpixel((204+i, round(320+j-shift))))
    mask = Image.new("L", jaw.size)
    ImageDraw.Draw(mask).ellipse((6, 2, jaw.width-7, jaw.height-3), fill=255)
    jaw.putalpha(mask.filter(ImageFilter.GaussianBlur(6)))
    atlas.paste(jaw, (240, 288))
    atlas.paste(base.crop(CROP).resize((240, 240), Image.Resampling.LANCZOS), (0, 0))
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
