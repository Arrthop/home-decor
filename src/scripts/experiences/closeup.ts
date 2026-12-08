/** Close-up: scroll-scrubbed zoom towards the material's surface. */
import { gsap, reduced } from '../motion';

export default function closeup(root: HTMLElement) {
  const img = root.querySelector<HTMLElement>('[data-closeup-img]')!;
  const zoom = root.querySelector<HTMLElement>('[data-closeup-zoom]')!;
  if (reduced) { gsap.set(img, { scale: 1.8 }); zoom.textContent = '1.8x'; return; }
  gsap.fromTo(img, { scale: 1 }, {
    scale: 3, ease: 'none',
    scrollTrigger: {
      trigger: root, start: 'top 75%', end: 'bottom 25%', scrub: 0.6,
      onUpdate: (self) => { zoom.textContent = `${(1 + self.progress * 2).toFixed(1)}x`; },
    },
  });
}
