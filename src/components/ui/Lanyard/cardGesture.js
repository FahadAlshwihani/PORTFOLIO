export const canDragCard = (pointerType, reducedMotion) => !reducedMotion && pointerType === 'mouse';

export function movedPastTap(start, event) {
  return Math.hypot(event.clientX - start.x, event.clientY - start.y) > (start.type === 'mouse' ? 6 : 9);
}

export function shouldFlipCard(start, event, now) {
  return Boolean(start && event.type === 'pointerup' && now - start.time < 450 && !movedPastTap(start, event));
}
