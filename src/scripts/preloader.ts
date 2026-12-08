/**
 * First-visit preloader. Progress is real: fonts, above-the-fold images and
 * anything registered with waitFor() (the hero wall's texture). Never shows a
 * number it has not measured.
 */
const pending: Promise<unknown>[] = [];
export const waitFor = (p: Promise<unknown>) => { pending.push(p); };

export function runPreloader(): Promise<void> {
  const root = document.documentElement;
  const el = document.querySelector<HTMLElement>('.preloader');
  if (!root.classList.contains('first-visit') || !el) {
    el?.setAttribute('hidden', '');
    return Promise.resolve();
  }
  const bar = el.querySelector<HTMLElement>('.preloader__bar')!;
  const pct = el.querySelector<HTMLElement>('[data-pct]')!;
  const imgs = [...document.images].filter((i) => i.loading !== 'lazy' && !i.complete);
  const items: Promise<unknown>[] = [
    document.fonts.ready,
    ...imgs.map((i) => new Promise((r) => { i.addEventListener('load', r, { once: true }); i.addEventListener('error', r, { once: true }); })),
    ...pending,
  ];
  let done = 0;
  const total = items.length;
  const update = () => {
    const f = total ? done / total : 1;
    bar.style.transform = `scaleX(${f})`;
    pct.textContent = `${Math.round(f * 100)}%`;
  };
  update();
  const all = Promise.all(items.map((p) => p.catch(() => undefined).then(() => { done++; update(); })));
  const timeout = new Promise((r) => setTimeout(r, 7000));
  return Promise.race([all, timeout]).then(() => new Promise<void>((resolve) => {
    try { sessionStorage.setItem('hd-visited', '1'); } catch {}
    setTimeout(() => {
      el.classList.add('is-done');
      setTimeout(() => { el.setAttribute('hidden', ''); root.classList.remove('first-visit'); }, 1700);
      resolve();
    }, 350);
  }));
}
