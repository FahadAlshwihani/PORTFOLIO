"""Create the local side-by-side review and GIF from real Canvas 2D captures."""
import argparse
import json
from pathlib import Path
from PIL import Image, ImageDraw
from avatar_sources import load_stickers

CASES = [('neutral', 3), ('happy', 10), ('laughing', 1), ('angry', 5),
         ('surprised', 2), ('yawning', 2), ('sleeping', 3)]
ALL = ['neutral','happy','laughing','angry','thinking','focused','surprised',
       'bored','drowsy','yawning','sleeping','waking','wink']
DARK, LIGHT = '#241c2e', '#e7dfd7'

def composite(img, color):
    panel = Image.new('RGB', img.size, color)
    panel.paste(img, (0,0), img)
    return panel

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('sources', type=Path)
    parser.add_argument('review', type=Path)
    args = parser.parse_args()
    folder = args.review
    source = load_stickers(args.sources)
    for bg, suffix in [(DARK,'dark'), (LIGHT,'light')]:
        sheet = Image.new('RGB', (900, 70+len(CASES)*201), '#19151e')
        pen = ImageDraw.Draw(sheet)
        for col,label in enumerate(['Original sticker','33e1598 canvas','Phase 12.3.2 canvas']):
            pen.text((16 + col*293,17),label,fill='white')
        pen.text((16,41),'#03 and #02 are lower-face references, not dedicated sleep or yawn stickers.',fill='#ddd1e4')
        for row,(name,ref) in enumerate(CASES):
            top=65+row*201
            pen.text((16,top),f'{name.capitalize()} / source #{ref:02}',fill='white')
            raw=source[ref-1][1]
            turn = 32 if ref == 10 else -10 if ref == 5 else 0
            source_y = 277 if ref in (1,10) else 292 if ref in (2,3) else 302
            for col,rgba in enumerate([raw.crop((68,64,444,440)), Image.open(folder/'before'/f'{name}.png'),Image.open(folder/'after'/f'{name}.png')]):
                img=composite(rgba.convert('RGBA'),bg)
                left=16+col*293
                sheet.paste(img.resize((116,116),Image.Resampling.LANCZOS),(left,top+25))
                crop=(109-turn,source_y-64,268-turn,source_y+33) if col == 0 else (101,178,222,249)
                detail=img.crop(crop).resize((151,93),Image.Resampling.LANCZOS)
                sheet.paste(detail,(left+125,top+37))
                for offset,size in [(0,60),(70,48)]:
                    sheet.paste(img.resize((size,size),Image.Resampling.LANCZOS),(left+125+offset,top+133))
        sheet.save(folder/f'lower-face-comparison-{suffix}.jpg', quality=96)

    contact = Image.new('RGB', (900, 59+((len(ALL)+3)//4)*206), '#19151e')
    pen = ImageDraw.Draw(contact)
    pen.text((12,14),'Phase 12.3.2 / Chromium Canvas 2D / 150px, 60px, 48px',fill='white')
    for i,name in enumerate(ALL):
        im=Image.open(folder/'after'/f'{name}.png').convert('RGBA')
        x,y=14+(i%4)*222,44+(i//4)*206
        pen.text((x,y),name.capitalize(),fill='white')
        contact.paste(composite(im,DARK).resize((150,150),Image.Resampling.LANCZOS),(x,y+22))
        contact.paste(composite(im,LIGHT).resize((60,60),Image.Resampling.LANCZOS),(x+152,y+34))
        contact.paste(composite(im,LIGHT).resize((48,48),Image.Resampling.LANCZOS),(x+158,y+103))
    contact.save(folder/'expressions.jpg',quality=95)

    run=json.loads((folder/'after'/'motion.json').read_text())
    frames=[]
    seen={}
    labels=[]
    for i,entry in enumerate(run):
        im=Image.open(folder/'after'/f'motion-{i:03d}.png').convert('RGBA')
        p=Image.new('RGB',(535,360),'#19151e')
        pen=ImageDraw.Draw(p)
        pen.text((12,12),f"Chromium / {entry['name']} / transition",fill='white')
        p.paste(composite(im,DARK),(8,32))
        detail=composite(im,LIGHT).crop((97,176,226,251)).resize((194,113),Image.Resampling.LANCZOS)
        p.paste(detail,(333,98))
        for x,size in [(344,60),(419,48)]:
            p.paste(composite(im,DARK).resize((size,size),Image.Resampling.LANCZOS),(x,240))
        frames.append(p)
        name=entry['name']
        seen[name]=seen.get(name,0)+1
        if seen[name] in (2,4):
            labels.append((f"{name} +{entry['duration']}ms",detail))
    durations = [max(40, b['duration']-a['duration']) if a['name']==b['name'] else 100 for a,b in zip(run,run[1:])] + [250]
    path=folder/'mouth-motion.gif'
    frames[0].save(path, save_all=True, append_images=frames[1:], duration=durations, loop=0, optimize=True)
    with Image.open(path) as gif:
        assert gif.n_frames > 80, 'Expected an actual multi-frame transition review'
        print('Motion:',gif.n_frames,'frames',path.stat().st_size,'bytes')
    board=Image.new('RGB',(840,((len(labels)+3)//4)*141),'#19151e')
    pen=ImageDraw.Draw(board)
    for i,(label,tile) in enumerate(labels):
        x,y=10+(i%4)*210,5+(i//4)*141
        pen.text((x,y),label,fill='white')
        board.paste(tile,(x,y+20))
    board.save(folder/'transition-frames.jpg',quality=94)

if __name__=='__main__':
    main()
