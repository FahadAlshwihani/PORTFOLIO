const selectionKey = 'portfolio.project-selection';
let returnPoint;

export function rememberShowcaseScroll(key, top, slug) { returnPoint = { key, top, slug }; }
export function getShowcaseReturn(key) { return returnPoint?.key === key ? returnPoint : null; }

export const projectPath = (slug) => `/projects/${encodeURIComponent(slug)}`;
export const wrapProjectIndex = (index, length) => ((index % length) + length) % length;

export function rememberProject(slug) {
  try { sessionStorage.setItem(selectionKey, slug); } catch { /* Storage can be disabled. */ }
}

export function selectedProjectIndex(projects, preferred) {
  let saved;
  try { saved = sessionStorage.getItem(selectionKey); } catch { /* Use the first project. */ }
  return Math.max(0, projects.findIndex(({ slug }) => slug === (preferred || saved)));
}

export function swipeDirection(dx, dy, width, cancelled) {
  return !cancelled && Math.abs(dx) >= Math.max(24, width * .1) && Math.abs(dx) > Math.abs(dy)
    ? -Math.sign(dx) : 0;
}
