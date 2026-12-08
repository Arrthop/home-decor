/** Home hero: the light follows the cursor (or drifts), strips rise in, the headline reveals. */
import { gsap, reduced, revealLines } from '../motion';

export default function libraryHero(root: HTMLElement) {
  const fan = root.querySelector<HTMLElement>('.fan')!;
  const title = root.querySelector<HTMLElement>('.lib-hero__title')!;
  const tl = revealLines(title);
  let lx = 62, ly = 30, tx = lx, ty = ly, last = 0, raf = 0;
  const set = () => { root.style.setProperty('--lx', `${lx}%`); root.style.setProperty('--ly', `${ly}%`); };
  root.addEventListener('pointermove', (e) => {
    const r = root.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width) * 100;
    ty = ((e.clientY - r.top) / r.height) * 100;
    last = performance.now();
  });
  const loop = (now: number) => {
    if (now - last > 2500) {
      const t = now / 1000;
      tx = 50 + Math.sin(t * 0.23) * 34; ty = 32 + Math.sin(t * 0.17 + 1) * 14;
    }
    lx += (tx - lx) * 0.06; ly += (ty - ly) * 0.06;
    set();
    raf = requestAnimationFrame(loop);
  };
  const io = new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf);
    if (e.isIntersecting && !reduced) raf = requestAnimationFrame(loop);
  });
  io.observe(root);
  // The hero carries the large logo; the header's small one waits until it scrolls away.
  const html = document.documentElement;
  new IntersectionObserver(([e]) => html.classList.toggle('hero-logo', e.isIntersecting), { rootMargin: '-80px 0px 0px 0px' })
    .observe(root.querySelector('.lib-hero__logo')!);
  document.addEventListener('hd:revealed', () => {
    fan.classList.add('is-in');
    gsap.delayedCall(reduced ? 0 : 0.5, () => tl.play());
  }, { once: true });
}
