let returnPoint;

export function rememberShowcaseScroll(key, top, slug) { returnPoint = { key, top, slug }; }
export function getShowcaseReturn(key) { return returnPoint?.key === key ? returnPoint : null; }

export const projectPath = (slug) => `/projects/${encodeURIComponent(slug)}`;
export const wrapProjectIndex = (index, length) => ((index % length) + length) % length;

export const projectLinkId = slug => `work-${slug}`;
