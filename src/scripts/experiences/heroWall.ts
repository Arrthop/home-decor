/** Hero: a WebGL brick-slip wall lit by a raking light that follows the cursor.
 *  Scrolling turns the wall from the Plain series to the Rusty series. */
import { BrickWall, webglAvailable, atlasFor } from '../../lib/wall';
import { waitFor } from '../preloader';
import { gsap, ScrollTrigger, EASE, reduced, revealLines } from '../motion';

export default function heroWall(root: HTMLElement) {
  const hero = root.querySelector<HTMLElement>('.hero')!;
  const canvas = hero.querySelector<HTMLCanvasElement>('canvas')!;
  const titles = [...hero.querySelectorAll<HTMLElement>('.hero__title')];
  const series = hero.querySelector<HTMLElement>('[data-series]');
  const rusty = hero.querySelector<HTMLElement>('.hero__fallback--rusty');
  let wall: BrickWall | null = null;

  if (webglAvailable()) {
    const rows = () => Math.max(10, Math.min(15, Math.round(innerHeight / 72)));
    wall = new BrickWall(canvas, { mode: 'hero', rows: rows(), atlas: atlasFor() });
    waitFor(wall.ready.then(() => canvas.classList.add('is-ready')));
    addEventListener('resize', () => wall?.set('uRows', rows()));
  } else {
    canvas.remove();
  }

  hero.addEventListener('pointermove', (e) => {
    const r = hero.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    wall?.pointAt(x, y);
    hero.style.setProperty('--lx', `${x * 100}%`);
    hero.style.setProperty('--ly', `${y * 100}%`);
  });

  // Headline 1 rises in after the preloader; headline 2 waits for the scroll.
  const [first, second] = titles;
  const firstIn = revealLines(first);
  const secondIn = revealLines(second);
  if (reduced) {
    second.hidden = true;
    return;
  }
  gsap.set(second, { autoAlpha: 1 });
  document.addEventListener('hd:revealed', () => firstIn.play(), { once: true });

  let swapped = false;
  ScrollTrigger.create({
    trigger: root,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    onUpdate: (self) => {
      const p = self.progress;
      wall?.set('uMix', p);
      if (rusty) rusty.style.opacity = String(Math.min(1, Math.max(0, (p - 0.25) * 2)));
      const want = p > 0.5;
      if (want === swapped) return;
      swapped = want;
      if (series) series.textContent = want ? 'Rusty series, CBK 18 to 22' : 'Plain series, CBK 01 to 12';
      const out = want ? first : second, inn = want ? second : first;
      gsap.to(out.querySelectorAll('.line-inner'), { yPercent: -108, duration: 0.9, ease: EASE, stagger: 0.06, overwrite: true });
      out.querySelectorAll<HTMLElement>('.line-mask').forEach((m) => (m.style.overflow = 'hidden'));
      inn.querySelectorAll<HTMLElement>('.line-mask').forEach((m) => (m.style.overflow = 'hidden'));
      gsap.fromTo(inn.querySelectorAll('.line-inner'), { yPercent: 108 }, { yPercent: 0, duration: 1.3, ease: EASE, stagger: 0.09, delay: 0.15, overwrite: true });
      out.setAttribute('aria-hidden', 'true');
      inn.removeAttribute('aria-hidden');
    },
  });
  void secondIn;
}
