import { useEffect, useRef } from 'react';

/** Anything the site treats as clickable — the follower snaps up over these. */
const HOT_SELECTOR =
  'a, button, input, textarea, select, summary, [role="button"], [role="link"], [tabindex]:not([tabindex="-1"])';

/** Places where the native cursor has to do the talking instead. */
const NATIVE_SELECTOR =
  'textarea, [disabled], [contenteditable]:not([contenteditable="false"]), ' +
  "input:not([type='checkbox']):not([type='radio']):not([type='button']):not([type='submit']):not([type='reset']):not([type='range']):not([type='file'])";

const walkable = (node: EventTarget | null): node is Element =>
  !!node && typeof (node as Element).closest === 'function';

/**
 * Neobrutalist follower cursor — a small ink-outlined square with a
 * Google-blue accent dot that trails the pointer (CSS transition lerp),
 * snaps up and turns brand yellow over anything clickable, and presses
 * down on click. Over text fields and disabled controls it fades out so
 * the native I-beam / not-allowed cursor can do its job, and it re-checks
 * what's under the pointer on scroll so it never shows a stale hover state.
 *
 * Desktop pointers only: `has-custom-cursor` (which hides the stock cursor)
 * is added on the first pointer move, so touch devices and no-JS visitors
 * keep the normal cursor. State transitions are pinned with !important in
 * the stylesheet so they tween even under prefers-reduced-motion — the
 * same carve-out the preloader uses.
 *
 * Mounted once in App.tsx, outside <Routes>, so it floats above every page
 * (including admin) and never gets trapped in a route's stacking context.
 */
export function CustomCursor() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)').matches) return;
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;

    let started = false;
    let lastX = -1;
    let lastY = -1;

    // Decide hover vs. native (text/disabled) state for the element under
    // the pointer.
    const restyle = (target: EventTarget | null) => {
      const native = walkable(target) && !!target.closest(NATIVE_SELECTOR);
      el.classList.toggle('is-native', native);
      el.classList.toggle('is-hover', !native && walkable(target) && !!target.closest(HOT_SELECTOR));
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      lastX = e.clientX;
      lastY = e.clientY;
      const wasVisible = el.classList.contains('is-visible');
      // While hidden (first frame, or returning from leaving the window)
      // the CSS transition is off, so this lands AT the pointer. Flush that
      // jump before revealing, otherwise the browser may tween it in from
      // wherever it last sat.
      el.style.transform = `translate3d(${lastX}px, ${lastY}px, 0)`;
      if (!wasVisible) void el.offsetHeight;
      if (!started) {
        started = true;
        root.classList.add('has-custom-cursor');
      }
      el.classList.add('is-visible');
      restyle(e.target);
    };

    // Scrolling moves content under a still pointer, so re-check there too.
    const onScroll = () => {
      if (lastX < 0) return;
      restyle(document.elementFromPoint(lastX, lastY));
    };

    const onDown = () => el.classList.add('is-press');
    const onUp = () => el.classList.remove('is-press');
    const onOut = (e: PointerEvent) => {
      if (e.relatedTarget) return;
      // Left the window (or the hovered node was removed from the DOM).
      el.classList.remove('is-visible', 'is-press');
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('pointerout', onOut);
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });

    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('pointerout', onOut);
      window.removeEventListener('scroll', onScroll, { capture: true });
      root.classList.remove('has-custom-cursor');
      el.classList.remove('is-visible', 'is-hover', 'is-native', 'is-press');
      el.style.transform = '';
    };
  }, []);

  return (
    <div className="cursor-follower" ref={ref} aria-hidden="true">
      <div className="cursor-follower-box" />
    </div>
  );
}
