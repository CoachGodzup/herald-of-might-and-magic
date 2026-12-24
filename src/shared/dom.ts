/** An element that is certainly in the page: a missing id is a bug, so it throws. */
export function $<T extends Element = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing element #${id}`);
  return el as unknown as T;
}

const ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s: string | null): string => (s ?? '').replace(/[&<>"']/g, c => ENTITIES[c]);

/** The closest ancestor of the event target that matches, if any. */
export const closest = <T extends Element = HTMLElement>(e: Event, selector: string): T | null =>
  e.target instanceof Element ? e.target.closest<T>(selector) : null;
