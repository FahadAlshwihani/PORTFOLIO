"""Encode the Chromium viewport recordings from expertise-review phase13."""
from pathlib import Path
import sys
from PIL import Image

folder = Path(sys.argv[1])
groups = {
    'scroll-down': ['scroll-down'], 'scroll-up': ['scroll-up'],
    'scroll-fast': ['scroll-fast'], 'scroll-reduced': ['scroll-reduced'],
    'motion-comparison': ['experience-chapter', 'expertise-reveal', 'contact-section'],
}
for name, prefixes in groups.items():
    frames = []
    durations = []
    for prefix in prefixes:
        paths = sorted(folder.glob(f'{prefix}-[0-9][0-9][0-9].png'))
        assert len(paths) >= 7, f'Missing browser frames for {prefix}'
        for p in paths:
            with Image.open(p) as raster:
                img = raster.convert('RGB')
                img.thumbnail((850, 625), Image.Resampling.LANCZOS)
                frames.append(img)
            durations.append(90 if name != 'scroll-fast' else 65)
        durations[-1] = 380
    output = folder / f'{name}.gif'
    frames[0].save(output, save_all=True, append_images=frames[1:], duration=durations, loop=0, optimize=True)
    with Image.open(output) as gif:
        print(output.name, gif.n_frames)
        assert gif.n_frames >= 7
