"""Register the *whole* lower face onto the original frontal head (Pillow only)."""
from PIL import Image, ImageChops, ImageDraw, ImageFilter

# Local texture in original sticker coordinates; does not include movable eyes,
# silhouette, scarf or facial outline. The matte is shared by every plate.
BOX = (178, 272, 335, 373)
TILE = (83, 54)
STRIDE = (85, 56)  # Transparent gutter around each drawImage source rectangle.
ATLAS_COLUMNS = 4

# Knots across the lower face: boundary / moustache tip / inner corner /
# philtrum / inner corner / moustache tip / boundary. Rows descend from the
# nose shadow through moustache crown, lip contact, lower lip, chin and beard.
X = [178, 198, 221, 256, 289, 314, 335]
OPEN = [
    [272, 272, 272, 272, 272, 272, 272],
    [284, 289, 281, 284, 282, 292, 284],
    [300, 297, 298, 300, 300, 301, 300],
    [324, 321, 315, 330, 317, 324, 324],
    [349, 345, 337, 342, 340, 345, 349],
    [373, 373, 373, 373, 373, 373, 373],
]

def grid(horizontal, rows):
    return [[(x, y) for x, y in zip(horizontal, row)] for row in rows]


def blend(a, b, t):
    return [[tuple(p + (q - p) * t for p, q in zip(a0, b0))
             for a0, b0 in zip(a1, b1)] for a1, b1 in zip(a, b)]


def shapes():
    return {
        'laugh': (grid(X, OPEN), grid(X, OPEN)),
        'rest': (grid([190, 214, 232, 258, 285, 303, 323], [
            [286, 284, 284, 292, 284, 285, 286],
            [304, 319, 308, 301, 308, 317, 304],
            [324, 333, 323, 315, 320, 332, 324],
            [340, 341, 332, 332, 332, 343, 340],
            [355, 354, 346, 341, 347, 352, 355],
            [379, 379, 379, 379, 379, 379, 379],
        ]), grid([178, 199, 225, 257, 285, 314, 335], [
            OPEN[0], [285, 288, 286, 285, 287, 289, 285],
            [304, 298, 300, 299, 300, 300, 304],
            [325, 318, 314, 313, 313, 320, 325],
            [349, 345, 337, 338, 339, 345, 349], OPEN[-1],
        ])),
        # #10 is the reference for the smaller smile, but its turn and hand
        # make #01 the better donor for undistorted corner and beard pixels.
        'happy': (grid(X, OPEN), grid([178, 198, 223, 256, 287, 314, 335], [
            OPEN[0], [284, 289, 281, 284, 282, 292, 284],
            [300, 297, 298, 300, 299, 301, 300],
            [324, 321, 310, 319, 311, 324, 324],
            [349, 345, 338, 337, 338, 345, 349], OPEN[-1],
        ])),
        'round': (grid([191, 212, 235, 255, 276, 298, 321], [
            [287, 285, 285, 294, 287, 286, 287],
            [306, 325, 307, 303, 307, 325, 306],
            [326, 339, 325, 317, 324, 339, 326],
            [346, 350, 350, 365, 351, 350, 346],
            [366, 365, 367, 375, 368, 364, 366],
            [396, 396, 396, 396, 396, 396, 396],
        ]), grid([178, 203, 233, 256, 278, 309, 335], [
            OPEN[0], [286, 307, 288, 285, 289, 309, 286],
            [308, 323, 305, 300, 305, 323, 308],
            [329, 338, 331, 340, 332, 338, 329],
            [350, 351, 349, 351, 349, 351, 350], OPEN[-1],
        ])),
        'tense': (grid([199, 226, 242, 267, 292, 312, 338], [
            [298, 299, 299, 307, 293, 290, 290],
            [318, 334, 320, 311, 311, 326, 308],
            [342, 347, 336, 330, 327, 340, 331],
            [354, 359, 348, 350, 345, 348, 345],
            [371, 370, 360, 355, 357, 361, 358],
            [393, 393, 393, 393, 393, 393, 393],
        ]), grid([178, 206, 225, 258, 286, 309, 335], [
            OPEN[0], [287, 299, 287, 286, 286, 295, 285],
            [305, 312, 306, 301, 301, 306, 304],
            [325, 328, 320, 320, 317, 324, 325],
            [349, 345, 338, 332, 339, 345, 349], OPEN[-1],
        ])),
    }


def warp(source, registered, destination):
    output = Image.new('RGBA', (BOX[2]-BOX[0], BOX[3]-BOX[1]))
    triangles = ((0, 0), (0, 1), (1, 1)), ((0, 0), (1, 1), (1, 0))
    for row in range(len(registered) - 1):
        for col in range(len(X) - 1):
            for triangle in triangles:
                a, b, c = [registered[row+i][col+j] for i, j in triangle]
                (x,y), (u,v), (p,q) = [(destination[row+i][col+j][0]-BOX[0],
                                         destination[row+i][col+j][1]-BOX[1]) for i,j in triangle]
                det = (u-x)*(q-y) - (p-x)*(v-y)
                if det <= 0:
                    raise ValueError('Folded lower-face registration')
                ux, uy = (q-y)/det, (x-p)/det
                vx, vy = (y-v)/det, (u-x)/det
                k = (b[0]-a[0])*ux + (c[0]-a[0])*vx
                l = (b[0]-a[0])*uy + (c[0]-a[0])*vy
                m = (b[1]-a[1])*ux + (c[1]-a[1])*vx
                n = (b[1]-a[1])*uy + (c[1]-a[1])*vy
                bounds = (max(0, int(min(x,u,p))), max(0, int(min(y,v,q))),
                          min(output.width, int(max(x,u,p))+2), min(output.height, int(max(y,v,q))+2))
                ox, oy, rx, ry = bounds
                if rx <= ox or ry <= oy:
                    continue
                tile = source.transform((rx-ox,ry-oy), Image.Transform.AFFINE,
                                        (k,l,a[0]+k*(ox-x)+l*(oy-y),m,n,a[1]+m*(ox-x)+n*(oy-y)),
                                        Image.Resampling.BICUBIC)
                mask = Image.new('L', tile.size)
                ImageDraw.Draw(mask).polygon([(x-ox,y-oy),(u-ox,v-oy),(p-ox,q-oy)], fill=255)
                output.paste(tile,(ox,oy),mask)
    return output


def refine_alignment(a, b, t):
    """Register small residual texture offsets, not a second pose warp.

    Match edge patches on a sparse local lattice. Low-confidence skin and the
    mouth interior (different topology) keep the manual landmark registration.
    Move both donors to the common sub-pose before mixing their color.
    """
    width, height = a.size
    step = 8
    cols, rows = (width-1)//step + 1, (height-1)//step + 1
    ap, bp = (im.convert('L').filter(ImageFilter.GaussianBlur(.8)).load() for im in (a,b))
    grid = []
    for j in range(rows + 1):
        row = []
        for i in range(cols + 1):
            x,y=i*step,j*step
            # Cavity and changing lip contact rely on the anatomical knots.
            safe = 10 < x < width-10 and 11 < y < height-10 and not (41 < x < 113 and 30 < y < 66)
            if not safe:
                row.append((0.,0.))
                continue
            pattern=[(dx,dy,ap[x+dx,y+dy]) for dx in (-4,-2,0,2,4) for dy in (-4,-2,0,2,4)]
            span=max(v for _,_,v in pattern)-min(v for _,_,v in pattern)
            if span < 20:
                row.append((0.,0.))
                continue
            def error(dx,dy):
                return sum((v-bp[x+u+dx,y+w+dy])**2 for u,w,v in pattern)/len(pattern)
            zero=error(0,0)
            best=min((error(dx,dy)+2*(dx*dx+dy*dy),dx,dy) for dx in range(-5,6) for dy in range(-6,7))
            confidence=min(1,max(0,(zero-best[0]-12)/(zero+1)*1.8))
            row.append((best[1]*confidence,best[2]*confidence))
        grid.append(row)

    def registered(im, value):
        mesh=[]
        for j in range(rows):
            for i in range(cols):
                x,y=i*step,j*step
                u,v=min(width,x+step),min(height,y+step)
                if u==x or v==y:
                    continue
                points=[]
                for xx,yy,dx,dy in ((x,y,i,j),(x,v,i,j+1),(u,v,i+1,j+1),(u,y,i+1,j)):
                    px,py=grid[dy][dx]
                    points.extend((xx+px*value, yy+py*value))
                mesh.append(((x,y,u,v),points))
        return im.transform(im.size,Image.Transform.MESH,mesh,Image.Resampling.BICUBIC)
    return registered(a,-t), registered(b,1-t)


def make_lower_atlas(original, sources, review):
    donors = {name: next(im for info, im in sources if info['pixelSha'].startswith(hash_)) for name, hash_ in
              [('rest','f75ae02db90b9d5b'), ('round','ab17e214f4e24478'),
               ('tense','b0842f657c902d5c')]}
    donors['happy'] = donors['laugh'] = original
    shape = shapes()
    # The yawn extends only the inner lower-face knots; no separate chin patch.
    shape['yawn'] = (shape['round'][0], [[(x,y+(1-abs(x-256)/85)*shift) for x,y in row]
                                         for shift,row in zip([0,0,0,7,5,0],shape['round'][1])])
    donors['yawn'] = donors['round']
    size = (BOX[2]-BOX[0], BOX[3]-BOX[1])
    mask = Image.new('L', size)
    ImageDraw.Draw(mask).polygon([(x-BOX[0],y-BOX[1]) for x,y in
        [(188,277),(215,274),(289,274),(321,278),(331,291),(330,313),(311,330),
         (295,344),(277,365),(238,365),(218,344),(201,329),(183,313),(183,290)]], fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(3))
    background = original.crop(BOX)
    # Guarantee that the far edge always uses the untouched frontal texture.
    for yy in range(mask.height):
        for xx in range(mask.width):
            edge = min(1,xx/5,yy/4,(mask.width-1-xx)/5,(mask.height-1-yy)/4)
            mask.putpixel((xx,yy),round(mask.getpixel((xx,yy))*edge))
    # Avoid the lowered #05 pose's cheek edge and scarf, while keeping the
    # moustache tips and central lip/chin contour at full coverage.
    tense_mask = Image.new('L', size)
    ImageDraw.Draw(tense_mask).polygon([(x-BOX[0],y-BOX[1]) for x,y in
        [(190,278),(320,278),(329,296),(319,313),(298,325),(287,348),
         (273,366),(241,366),(220,343),(206,323),(191,309)]],fill=255)
    tense_mask = ImageChops.multiply(mask, tense_mask.filter(ImageFilter.GaussianBlur(4)))

    def registered_plate(name, registration, destination):
        pixels = warp(donors[name], registration, destination)
        edge = ImageChops.multiply(tense_mask if name == 'tense' else mask, pixels.getchannel('A'))
        return Image.composite(pixels,background,edge)

    def plate(start, end, t):
        start_grid, start_pose = shape[start]
        end_grid, end_pose = shape[end]
        dst = blend(start_pose, end_pose, t)
        a = registered_plate(start, start_grid, dst)
        if not t or start in ('happy','round'):
            return a  # Same donor along this segment; geometry alone does the work.
        b = registered_plate(end, end_grid, dst)
        if t == 1:
            return b
        a,b=refine_alignment(a,b,t)
        if end in ('happy','round'):
            # Align the mouth contact and transition the cavity as a real
            # shaded interior, not a near-transparent pink hole. Geometry
            # starts near closed; donor contrast catches up before peak open.
            color=1-(1-t)**1.7
        else:
            color=t
        return Image.blend(a,b,color)

    frames = [('rest','rest',0)]
    for start,end,steps in [('rest','happy',4),('happy','laugh',3),('rest','round',5),('round','yawn',2),('rest','tense',3)]:
        frames += [(start,end,i/steps) for i in range(1,steps+1)]
    atlas = Image.new('RGBA', (STRIDE[0]*ATLAS_COLUMNS, STRIDE[1]*((len(frames)+ATLAS_COLUMNS-1)//ATLAS_COLUMNS)))
    for i,(a,b,t) in enumerate(frames):
        image = plate(a,b,t)
        if t in (0,1):
            image.resize((size[0]*3,size[1]*3)).save(review/f'plate-{a if not t else b}.png')
        atlas.paste(image.resize(TILE,Image.Resampling.LANCZOS),
                    (1+i%ATLAS_COLUMNS*STRIDE[0],1+i//ATLAS_COLUMNS*STRIDE[1]))
    return atlas
