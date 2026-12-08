/** Room assembly: pins once the room fills the screen, then lights one material at a time. */
import { gsap, canPin } from '../motion';

interface Spot { x: number; y: number; rx: number; ry: number }

export default function room(root: HTMLElement) {
  const lit = root.querySelector<HTMLElement>('[data-lit]')!;
  const tags = [...root.querySelectorAll<HTMLElement>('[data-tag]')];
  const names = [...root.querySelectorAll<HTMLElement>('[data-layer-name]')];
  const spots = tags.map((t) => JSON.parse(t.dataset.spot!) as Spot);
  const set = (s: Spot) => ({ '--x': `${s.x}%`, '--y': `${s.y}%`, '--rx': `${s.rx}%`, '--ry': `${s.ry}%` });
  if (!canPin) {
    root.classList.add('is-static');
    names.forEach((n) => n.classList.add('is-on'));
    return;
  }
  gsap.set(lit, { ...set({ x: 50, y: 50, rx: 0, ry: 0 }) });
  gsap.set(tags, { autoAlpha: 0, y: 6 });
  const tl = gsap.timeline({
    defaults: { ease: 'power2.inOut' },
    scrollTrigger: { trigger: root, start: 'top top', end: () => `+=${innerHeight * 3.2}`, pin: true, scrub: 0.8, anticipatePin: 1, invalidateOnRefresh: true },
  });
  spots.forEach((s, i) => {
    tl.to(lit, { ...set(s), duration: 1 }, i * 1.4)
      .to(tags, { autoAlpha: (j) => (j === i ? 1 : 0), y: (j) => (j === i ? 0 : 6), duration: 0.4 }, i * 1.4 + 0.5)
      .add(() => names.forEach((n, j) => n.classList.toggle('is-on', j === i)), i * 1.4 + 0.5);
  });
  const end = spots.length * 1.4;
  tl.to(lit, { ...set({ x: 50, y: 55, rx: 160, ry: 160 }), duration: 1.2 }, end)
    .to(tags, { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.05 }, end + 0.4)
    .add(() => names.forEach((n) => n.classList.add('is-on')), end + 0.4)
    .to({}, { duration: 0.6 });
}
