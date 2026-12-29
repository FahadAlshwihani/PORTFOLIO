const controls = 'a[href], button, summary, input[type="button"], input[type="submit"], [role="button"], [role="link"]';

export function meaningfulControl(target) {
  const control = target?.closest?.(controls);
  return control && !control.matches(':disabled, [aria-disabled="true"]') && !control.closest('[inert]')
    ? control : null;
}

// Geometry only. Never evaluate Selection.toString() or retain its range.
export function selectionCenter(selection, viewportWidth, viewportHeight) {
  if (!selection || selection.isCollapsed || !selection.rangeCount) return null;
  const anchor = selection.anchorNode;
  const node = anchor?.nodeType === 1 ? anchor : anchor?.parentElement;
  if (!node?.closest('main') || node.closest('input, textarea, [contenteditable="true"]')) return null;
  const bounds = selection.getRangeAt(0).getBoundingClientRect?.();
  if (!bounds || bounds.width < 8 || bounds.height < 3 || bounds.bottom <= 0 || bounds.top >= viewportHeight
    || bounds.right <= 0 || bounds.left >= viewportWidth) return null;
  return [(Math.max(0, bounds.left) + Math.min(viewportWidth, bounds.right)) / 2,
    (Math.max(0, bounds.top) + Math.min(viewportHeight, bounds.bottom)) / 2];
}
