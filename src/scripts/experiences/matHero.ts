/** Collection hero: a soft light follows the cursor; the photograph settles in on arrival. */
import { gsap, reduced } from '../motion';

export default function matHero(root: HTMLElement) {
  const img = root.querySelector<HTMLElement>('[data-hero-img]')!;
  if (reduced) return;
  gsap.fromTo(img, { scale: 1.12 }, { scale: 1, duration: 2.4, ease: 'power3.out' });
  gsap.to(img, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: root, start: 'top top', end: 'bottom top', scrub: true } });
  let tx = 0.7, ty = 0.3, lx = tx, ly = ty, raf = 0;
  const loop = () => {
    lx += (tx - lx) * 0.07; ly += (ty - ly) * 0.07;
    root.style.setProperty('--lx', `${lx * 100}%`); root.style.setProperty('--ly', `${ly * 100}%`);
    raf = requestAnimationFrame(loop);
  };
  root.addEventListener('pointermove', (e) => {
    const r = root.getBoundingClientRect();
    tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height;
  });
  new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) raf = requestAnimationFrame(loop); }).observe(root);
}
