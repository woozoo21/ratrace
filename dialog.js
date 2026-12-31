// ============================================================
// DIALOG.JS — keep keyboard focus inside an open dialog, and give it back
// to whatever had it once the dialog closes.
// ============================================================

const FOCUSABLE = 'button, input, select, textarea, a[href], [tabindex]:not([tabindex="-1"])';
const open = new Map();       // dialog element → release()

/** Trap Tab inside `el` and focus `first` (or its first control). Safe to call twice. */
export function holdFocus(el, first = null) {
  if (open.has(el)) return;
  const before = document.activeElement;
  const items = () => [...el.querySelectorAll(FOCUSABLE)].filter((x) => !x.disabled && x.offsetParent !== null);
  const onKey = (e) => {
    if (e.key !== 'Tab') return;
    const list = items();
    if (!list.length) return;
    const a = list[0], z = list[list.length - 1];
    if (!el.contains(document.activeElement)) { e.preventDefault(); a.focus(); }
    else if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  };
  document.addEventListener('keydown', onKey, true);
  requestAnimationFrame(() => (first || items()[0])?.focus({ preventScroll: true }));
  open.set(el, () => {
    document.removeEventListener('keydown', onKey, true);
    if (before && document.contains(before) && before !== document.body) before.focus({ preventScroll: true });
  });
}

/** Stop trapping focus in `el` and return focus to where it was. */
export function releaseFocus(el) {
  const release = open.get(el);
  if (!release) return;
  open.delete(el);
  release();
}
