export function frameHeroCard(width, height, frameHeight, cardHeight, gap, cardAspect) {
  const size = Math.min(cardHeight, width * 0.72 / cardAspect);
  return { size, top: Math.min(frameHeight, height) - size - gap };
}

// A smooth saturation band: normal movement is 1:1 until the edge margin.
export function resistEdge(value, min, max, zone) {
  const band = Math.min(zone, (max - min) / 2);
  if (band <= 0) return (min + max) / 2;
  if (value < min + band) return min + band * Math.exp((value - min - band) / band);
  if (value > max - band) return max - band * Math.exp((max - band - value) / band);
  return value;
}

export function lanyardDpr(width, height, device, tierDpr) {
  return Math.min(device, tierDpr, width < 768 ? 1.5 : 2, Math.sqrt(2200000 / (width * height)));
}
