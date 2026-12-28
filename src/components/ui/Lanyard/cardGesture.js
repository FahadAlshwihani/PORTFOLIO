export const canDragCard = (pointerType, reducedMotion) => !reducedMotion &&
  (pointerType === 'mouse' || pointerType === 'pen');

export function movedPastTap(start, event) {
  return Math.hypot(event.clientX - start.x, event.clientY - start.y) > (start.type === 'touch' ? 9 : 6);
}

export function shouldFlipCard(start, event, now) {
  return Boolean(start && event.type === 'pointerup' && now - start.time < 450 && !movedPastTap(start, event));
}
