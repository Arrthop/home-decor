import { lenis } from './motion';

export function initMenu() {
  const drawer = document.querySelector<HTMLElement>('[data-drawer]');
  const openBtn = document.querySelector<HTMLButtonElement>('[data-menu-open]');
  if (!drawer || !openBtn) return;
  const panel = drawer.querySelector<HTMLElement>('.drawer__panel')!;
  const focusables = () => [...panel.querySelectorAll<HTMLElement>('a, button')];
  let lastFocus: HTMLElement | null = null;

  const open = () => {
    lastFocus = document.activeElement as HTMLElement;
    drawer.classList.add('is-open');
    openBtn.setAttribute('aria-expanded', 'true');
    lenis?.stop();
    document.body.style.overflow = 'hidden';
    setTimeout(() => focusables()[0]?.focus(), 60);
  };
  const close = () => {
    drawer.classList.remove('is-open');
    openBtn.setAttribute('aria-expanded', 'false');
    lenis?.start();
    document.body.style.overflow = '';
    lastFocus?.focus();
  };
  openBtn.addEventListener('click', open);
  drawer.querySelectorAll('[data-menu-close]').forEach((b) => b.addEventListener('click', close));
  drawer.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
    if (e.key !== 'Tab') return;
    const f = focusables();
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  panel.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => { drawer.classList.remove('is-open'); lenis?.start(); document.body.style.overflow = ''; }));
}
