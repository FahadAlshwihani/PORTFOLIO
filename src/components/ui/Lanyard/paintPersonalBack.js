const traceRoundedRect = (ctx, x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
};

export function paintPersonalBack(ctx, img, { name, roleLine1, roleLine2, isArabic }) {
    const width = 1024, height = 1440;
    const frame = { x: 76, y: 165, width: 872, height: 856, radius: 32 };

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    if (!img) return;

    ctx.save();
    ctx.scale(ctx.canvas.width / width, ctx.canvas.height / height);

    // Move the crop window down into the original photo, removing headroom
    // without either stretching the image or modifying the source asset.
    ctx.save();
    traceRoundedRect(ctx, frame.x, frame.y, frame.width, frame.height, frame.radius);
    ctx.clip();
    const scale = Math.max(frame.width / img.width, frame.height / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, frame.x + (frame.width - dw) / 2,
        frame.y + (frame.height - dh) * 0.32, dw, dh);
    ctx.restore();

    const nameFont = size => isArabic ? `700 ${size}px "Thmanyah Display", serif` : `bold ${size}px Georgia, serif`;
    const roleFont = size => isArabic ? `700 ${size}px "Thmanyah Sans", sans-serif` : `700 ${size}px Inter, Arial, sans-serif`;
    const fit = (text, size, font) => {
        ctx.font = font(size);
        const ink = ctx.measureText(text);
        const breadth = Math.max(ink.width, 2 * ink.actualBoundingBoxLeft, 2 * ink.actualBoundingBoxRight);
        return size * Math.min(1, frame.width / breadth);
    };

    ctx.textRendering = 'geometricPrecision';
    ctx.direction = isArabic ? 'rtl' : 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#17131d';
    ctx.font = nameFont(fit(name, isArabic ? 110 : 103, nameFont));
    ctx.fillText(name, width / 2, 1140);

    const roleSize = isArabic ? 64 : 60;
    ctx.font = roleFont(Math.min(fit(roleLine1, roleSize, roleFont), fit(roleLine2, roleSize, roleFont)));
    ctx.fillStyle = '#382f44';
    ctx.fillText(roleLine1, width / 2, 1265);
    ctx.fillText(roleLine2, width / 2, isArabic ? 1352 : 1346);
    ctx.restore();
}
