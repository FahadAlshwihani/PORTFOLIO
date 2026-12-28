// Both render paths use the same sRGB stops. The edge shade is applied
// before drawing any foreground assets.
const edgeStops = [
  [0, 1], [.04, .96], [.09, .56], [.14, .16], [.18, 0],
  [.82, 0], [.86, .16], [.91, .56], [.96, .96], [1, 1],
];

export function atmosphereBackground(color) {
  const shade = edgeStops.map(([at, alpha]) => `rgba(0,0,0,${alpha}) ${Math.round(at * 100)}%`).join(',');
  return `linear-gradient(to bottom, ${shade}), radial-gradient(ellipse 72% 62% at 50% 52%, ${color}, #040405)`;
}

export function paintAtmosphere(ctx, width, height, color) {
  ctx.save();
  ctx.translate(width * .5, height * .52);
  ctx.scale(width * .72, height * .62);
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  light.addColorStop(0, color);
  light.addColorStop(1, '#040405');
  ctx.fillStyle = light;
  ctx.fillRect(-.5 / .72, -.52 / .62, 1 / .72, 1 / .62);
  ctx.restore();
  const shade = ctx.createLinearGradient(0, 0, 0, height);
  edgeStops.forEach(([at, alpha]) => shade.addColorStop(at, `rgba(0,0,0,${alpha})`));
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);
}
