/** 4 mm moment: the slip turns from face to edge at true proportion, then bends. */
import { gsap, ScrollTrigger, EASE, canPin } from '../motion';

const L = 230, T = 4, X0 = 20, CY = 55;

/** A 230 x 4 slip bent with sagitta s (mm), as a filled outline. */
function bentPath(s: number) {
  const top: string[] = [], bottom: string[] = [];
  for (let i = 0; i <= 32; i++) {
    const u = i / 32, x = X0 + u * L;
    const y = CY - T / 2 + s * (1 - Math.pow(2 * u - 1, 2)) - s / 2;
    top.push(`${x.toFixed(2)} ${y.toFixed(2)}`);
    bottom.unshift(`${x.toFixed(2)} ${(y + T).toFixed(2)}`);
  }
  return `M${top.join(' L')} L${bottom.join(' L')} Z`;
}

export default function fourmm(root: HTMLElement) {
  const slip = root.querySelector<SVGGElement>('[data-slip]')!;
  const core = root.querySelector<SVGRectElement>('[data-core]')!;
  const bend = root.querySelector<SVGPathElement>('[data-bend]')!;
  const faceDims = root.querySelectorAll('[data-dim-face]');
  const edgeDims = root.querySelector('[data-dim-edge]')!;
  const steps = [...root.querySelectorAll<HTMLElement>('.fourmm__step')];
  const state = { s: 0 };
  const draw = () => bend.setAttribute('d', bentPath(state.s));
  draw();

  const tl = gsap.timeline({ defaults: { ease: 'none' }, paused: true });
  tl.to(slip, { scaleY: T / 60, duration: 1, ease: EASE }, 0)
    .to(core, { opacity: 1, duration: 0.6 }, 0.35)
    .to(faceDims, { opacity: 0, duration: 0.4 }, 0)
    .to(steps[0], { autoAlpha: 0, y: -16, duration: 0.3 }, 0.2)
    .fromTo(steps[1], { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.3 }, 0.5)
    .to(edgeDims, { opacity: 1, duration: 0.4 }, 0.9)
    .to(edgeDims, { opacity: 0, duration: 0.3 }, 1.7)
    .set(slip, { opacity: 0 }, 1.9)
    .set(bend, { opacity: 1 }, 1.9)
    .to(state, { s: 22, duration: 1.2, ease: 'sine.inOut', onUpdate: draw }, 1.9)
    .to(steps[1], { autoAlpha: 0, y: -16, duration: 0.3 }, 1.8)
    .fromTo(steps[2], { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.3 }, 2.0);

  if (!canPin) {
    // Reduced motion: show the edge-on drawing with its dimension, all text visible.
    tl.progress(0.42);
    gsap.set(steps, { autoAlpha: 1, y: 0 });
    return;
  }
  const pin = root.querySelector('.fourmm__pin')!;
  ScrollTrigger.create({ trigger: pin, start: 'top top', end: '+=220%', pin: true, scrub: 0.8, anticipatePin: 1, animation: tl });
}
