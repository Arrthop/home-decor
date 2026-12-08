/** Process: a single brass line draws down through the five steps. */
import { gsap, ScrollTrigger, reduced } from '../motion';

export default function process(root: HTMLElement) {
  const fill = root.querySelector('.process__rail-fill')!;
  const steps = [...root.querySelectorAll<HTMLElement>('.process__step')];
  if (reduced) { steps.forEach((s) => s.classList.add('is-on')); return; }
  gsap.to(fill, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: root, start: 'top 65%', end: 'bottom 65%', scrub: true } });
  steps.forEach((s) => ScrollTrigger.create({ trigger: s, start: 'top 65%', onToggle: (self) => s.classList.toggle('is-on', self.isActive || self.progress === 1), end: 'max' }));
}
