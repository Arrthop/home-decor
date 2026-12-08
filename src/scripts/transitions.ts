/**
 * Route transitions: an Obsidian Green shutter with a brass edge closes over
 * the page, the next page loads as real HTML, and the shutter lifts off it.
 * Cards marked [data-expand] first grow into a full-bleed plate.
 */
import { reduced } from './motion';

const shutter = () => document.querySelector<HTMLElement>('.shutter');

export function arrive() {
  const root = document.documentElement;
  try { sessionStorage.removeItem('hd-shutter'); } catch {}
  if (!root.classList.contains('arriving')) return;
  const s = shutter();
  requestAnimationFrame(() => {
    root.classList.remove('arriving');
    s?.classList.add('is-leaving');
    setTimeout(() => s?.classList.remove('is-leaving'), 1200);
  });
}

function isInternal(a: HTMLAnchorElement, e: MouseEvent) {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
  if (a.target && a.target !== '_self') return false;
  if (a.hasAttribute('download') || a.dataset.noTransition !== undefined) return false;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin) return false;
  if (url.pathname === location.pathname && url.hash) return false;
  return true;
}

function expand(card: HTMLElement): Promise<void> {
  const img = card.querySelector('img');
  if (!img) return Promise.resolve();
  const r = img.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = 'expander';
  el.style.backgroundImage = `url(${img.currentSrc || img.src})`;
  Object.assign(el.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
  document.body.appendChild(el);
  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      el.style.transition = 'all 0.95s cubic-bezier(0.76,0,0.24,1)';
      Object.assign(el.style, { left: '0px', top: '0px', width: '100vw', height: '100vh' });
      setTimeout(resolve, 820);
    });
  });
}

export function initTransitions() {
  arrive();
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      shutter()?.classList.remove('is-covering', 'is-leaving');
      document.querySelectorAll('.expander').forEach((x) => x.remove());
    }
  });
  if (reduced) return;
  document.addEventListener('click', async (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href]');
    if (!a || !isInternal(a, e)) return;
    e.preventDefault();
    const go = () => {
      try { sessionStorage.setItem('hd-shutter', '1'); } catch {}
      location.href = a.href;
    };
    if (a.matches('[data-expand]')) {
      await expand(a);
      go();
      return;
    }
    const s = shutter();
    s?.classList.add('is-covering');
    setTimeout(go, 850);
  });
}
