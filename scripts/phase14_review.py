"""Make aligned project sheets, frame sequences and a range report from local Chromium captures."""
import json
import sys
from pathlib import Path
from PIL import Image, ImageDraw

before, after = (Path(arg) for arg in sys.argv[1:])

for path in (before, after):
    rows = json.loads((path/'project-layout.json').read_text())
    result = {}
    for lang,w,h in sorted({(r['lang'],r['w'],r['h']) for r in rows}):
        states = [r for r in rows if (r['lang'],r['w'],r['h']) == (lang,w,h)]
        def range_(values):
            values=list(values)
            return round(max(values)-min(values), 2)
        result[f'{lang}-{w}x{h}'] = {key: range_(r[key] for r in states) for key in ['titleTextY','height']}
        for key, value in states[0].items():
            if isinstance(value,list):
                result[f'{lang}-{w}x{h}'][key] = [range_(r[key][i] for r in states) for i in range(len(value))]
    (path/'project-anchor-ranges.json').write_text(json.dumps(result,indent=2))

for lang in ('en','ar'):
    for width in (1440,390):
        slugs = ['aarc','shahm-law','kneeguide','tripsplit','dorina-pro','student-results','terhal','oqol','codeduo','social']
        thumb = (365,285) if width == 1440 else (200,435)
        stride = thumb[1]+25
        sheet = Image.new('RGB',(4*(thumb[0]+12)+16,5*stride+45),'#100c16')
        label = ImageDraw.Draw(sheet)
        label.text((13,15),f'{lang.upper()} / {width}px / Left: Phase 13 - Right: Phase 14',fill='white')
        for n,slug in enumerate(slugs):
            y = 38 + n//2 * stride
            for i, path in enumerate((before,after)):
                x = 10 + (2*(n%2)+i)*(thumb[0]+12)
                with Image.open(path/f'{lang}-{width}-{slug}.png') as frame:
                    frame.thumbnail(thumb,Image.Resampling.LANCZOS)
                    sheet.paste(frame,(x,y+16))
                label.text((x,y),f'{slug} / {"before" if i==0 else "after"}',fill='#ded2e7')
        sheet.save(after/f'projects-{lang}-{width}.jpg',quality=92)

for group in ('project-cycle','project-rapid','project-reveal'):
    seq = []
    for path in sorted(after.glob(f'{group}-[0-9][0-9][0-9].png')):
        with Image.open(path) as image:
            frame=image.convert('RGB')
            frame.thumbnail((780,580),Image.Resampling.LANCZOS)
            seq.append(frame)
    if len(seq) > 8:
        path = after/f'{group}.gif'
        seq[0].save(path,save_all=True,append_images=seq[1:],duration=125,loop=0,optimize=True)
        with Image.open(path) as gif:
            print(group,gif.n_frames)
