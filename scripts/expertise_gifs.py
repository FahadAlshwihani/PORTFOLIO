"""Export animated GIFs from the local Chromium diorama captures."""
import argparse
import json
from pathlib import Path

from PIL import Image, ImageDraw


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('review', type=Path)
    args = parser.parse_args()
    for scene in ('web', 'backend', 'deployment', 'business'):
        series = f'{scene}-motion'
        times = json.loads((args.review / f'{series}-times.json').read_text())
        frames = []
        for i in range(len(times)):
            with Image.open(args.review / f'{series}-{i:03d}.png') as raster:
                frames.append(raster.convert('RGB'))
        durations = [max(20, b - a) for a, b in zip(times, times[1:])] + [180]
        destination = args.review / f'{scene}.gif'
        frames[0].save(destination, save_all=True, append_images=frames[1:],
                       duration=durations, loop=0, optimize=True)
        with Image.open(destination) as result:
            if result.n_frames < 10:
                raise ValueError(f'Incomplete recording for {scene}')
            print(scene, result.size, result.n_frames, destination.stat().st_size)
    for lang in ('en', 'ar'):
        tiles = []
        crops = json.loads((args.review / f'mobile-{lang}-crops.json').read_text())
        for i, crop in enumerate(crops, start=1):
            with Image.open(args.review / f'mobile-{lang}-card-{i}.png') as tile:
                tiles.append(tile.crop(crop).convert('RGB'))
        width = max(tile.width for tile in tiles)
        result = Image.new('RGB', (2 * width + 52, 68 + max(t.height for t in tiles[:2])
                                   + max(t.height for t in tiles[2:])), '#0c0b10')
        ImageDraw.Draw(result).text((18, 17), f'390px Chromium touch emulation / {lang.upper()} / four real card captures', fill='#ccb9e5')
        for i, tile in enumerate(tiles):
            result.paste(tile, (18 + (i % 2) * (width + 16), 40 + (i // 2) * (max(t.height for t in tiles[:2]) + 12)))
        result.thumbnail((1160, 1750))
        result.save(args.review / f'mobile-{lang}-all.jpg', quality=92)


if __name__ == '__main__':
    main()
