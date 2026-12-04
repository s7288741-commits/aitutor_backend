// Motion tokens. Mirrors DESIGN.md §7 and the CSS tokens in globals.css.

export const EASE = [0.22, 1, 0.36, 1] as const;

export const DURATION = {
  hover: 0.15,
  ui: 0.4,
  reveal: 0.8,
} as const;

export const STAGGER = 0.07;

/** Brings a step's top edge back into view when the step changes (skips if already visible). */
export function scrollIntoViewTop(el: HTMLElement | null, offset = 112) {
  if (!el || typeof window === "undefined") return;
  const top = el.getBoundingClientRect().top + window.scrollY - offset;
  if (window.scrollY <= top) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: Math.max(0, top), behavior: reduced ? "auto" : "smooth" });
}

export const RISE = {
  small: 12,
  large: 24,
} as const;
