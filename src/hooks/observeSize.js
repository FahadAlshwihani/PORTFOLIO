// Optional layout enhancement. Some embedded browsers expose the API but
// throw on construction or first observation. Callers retain their fallback.
export default function observeSize(callback, ...elements) {
  if (typeof ResizeObserver === 'undefined') return null;
  let observer;
  try {
    observer = new ResizeObserver(callback);
    for (const element of elements) if (element) observer.observe(element);
    return observer;
  } catch {
    observer?.disconnect();
    return null;
  }
}
