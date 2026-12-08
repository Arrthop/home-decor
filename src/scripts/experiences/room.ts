/** Room assembly: one elevation built layer by layer as you scroll. */
import { gsap, canPin } from '../motion';

export default function room(root: HTMLElement) {
  const layers = [...root.querySelectorAll<HTMLElement>('[data-layer]')];
  const tags = [...root.querySelectorAll<HTMLElement>('[data-tag]')];
  const names = [...root.querySelectorAll<HTMLElement>('[data-layer-name]')];
  if (!canPin) { names.forEach((n) => n.classList.add('is-on')); return; }
  gsap.set(layers, { clipPath: 'inset(100% 0 0 0)' });
  gsap.set(tags, { autoAlpha: 0, y: 8 });
  const tl = gsap.timeline({
    // Pin the composition centred in the viewport, not the section's top padding.
    scrollTrigger: { trigger: root.querySelector('.room-asm')!, start: () => (root.querySelector<HTMLElement>('.room-asm')!.offsetHeight < innerHeight - 80 ? 'center center+=30' : 'top top+=80'), end: '+=200%', pin: root, scrub: 0.8, anticipatePin: 1, invalidateOnRefresh: true },
  });
  layers.forEach((layer, i) => {
    tl.to(layer, { clipPath: 'inset(0% 0 0 0)', duration: 1, ease: 'power2.inOut' }, i)
      .to(tags[i], { autoAlpha: 1, y: 0, duration: 0.4 }, i + 0.6)
      .add(() => names.forEach((n, j) => n.classList.toggle('is-on', j <= i)), i + 0.5);
  });
  tl.to(tags, { autoAlpha: 0, duration: 0.5 }, layers.length + 0.3);
}
