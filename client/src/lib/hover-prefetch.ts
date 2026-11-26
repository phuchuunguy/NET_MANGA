const PREFETCH_DELAY_MS = 120;
const pendingPrefetches = new WeakMap<Element, number>();

export function scheduleHoverPrefetch(
  element: Element,
  prefetch: () => void
) {
  cancelHoverPrefetch(element);
  const timer = window.setTimeout(() => {
    pendingPrefetches.delete(element);
    prefetch();
  }, PREFETCH_DELAY_MS);
  pendingPrefetches.set(element, timer);
}

export function cancelHoverPrefetch(element: Element) {
  const timer = pendingPrefetches.get(element);
  if (timer !== undefined) {
    window.clearTimeout(timer);
    pendingPrefetches.delete(element);
  }
}
