import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CustomEase } from 'gsap/CustomEase';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger, CustomEase);

/** The house ease: slow out, no bounce. Same curve as --ease-atelier. */
export const EASE = CustomEase.create('atelier', '0.19,1,0.22,1');
export const SHUTTER = CustomEase.create('shutter', '0.76,0,0.24,1');

const root = document.documentElement;
export const reduced = root.classList.contains('reduced');
/** Pinned, scroll-scrubbed scenes. Off for reduced motion. */
export const canPin = !reduced;
/** Horizontal pinning is kept for wide screens; phones swipe natively. */
export const canPinWide = () => !reduced && window.matchMedia('(min-width: 900px)').matches;

export let lenis: Lenis | null = null;

export function initScroll() {
  if (reduced) return;
  lenis = new Lenis({ duration: 1.35, easing: (t) => 1 - Math.pow(1 - t, 4), smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis?.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  // Same-page anchors go through Lenis so the motion stays consistent.
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!a || a.getAttribute('href') === '#') return;
    const target = document.querySelector(a.getAttribute('href')!);
    if (!target) return;
    e.preventDefault();
    lenis?.scrollTo(target as HTMLElement, { offset: -40 });
    history.replaceState(null, '', a.getAttribute('href'));
  });
}

/**
 * Split a heading into masked lines. Words keep their inline formatting
 * (e.g. an italic <em>) by cloning their inline ancestors.
 */
function splitLines(el: HTMLElement) {
  if (el.dataset.split) return [...el.querySelectorAll<HTMLElement>('.line-inner')];
  const words: HTMLElement[] = [];
  let gap = false;
  const walk = (node: Node, wrappers: Element[]) => {
    node.childNodes.forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        (child.textContent ?? '').split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (!part.trim()) { gap = true; return; }
          let inner: Node = document.createTextNode(part);
          for (let i = wrappers.length - 1; i >= 0; i--) {
            const w = wrappers[i].cloneNode(false) as Element;
            w.appendChild(inner);
            inner = w;
          }
          const span = document.createElement('span');
          span.style.display = 'inline-block';
          span.appendChild(inner);
          if (gap) span.dataset.gap = '1';
          gap = false;
          words.push(span);
        });
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        if ((child as Element).tagName === 'BR') { words.push(document.createElement('br') as unknown as HTMLElement); return; }
        walk(child, [...wrappers, child as Element]);
      }
    });
  };
  walk(el, []);
  el.textContent = '';
  words.forEach((w) => { if (w.dataset?.gap) el.append(' '); el.appendChild(w); });
  // Group by rendered line.
  const lines: HTMLElement[][] = [];
  let top = -Infinity;
  words.forEach((w) => {
    if (w.tagName === 'BR') { top = -Infinity; return; }
    const t = w.offsetTop;
    if (Math.abs(t - top) > 4) { lines.push([]); top = t; }
    lines[lines.length - 1].push(w);
  });
  el.textContent = '';
  const inners = lines.map((ws) => {
    const mask = document.createElement('span');
    mask.className = 'line-mask';
    const inner = document.createElement('span');
    inner.className = 'line-inner';
    ws.forEach((w, i) => { if (i > 0 && w.dataset.gap) inner.append(' '); inner.appendChild(w); });
    mask.appendChild(inner);
    el.appendChild(mask);
    return inner;
  });
  el.dataset.split = '1';
  return inners;
}

export function revealLines(el: HTMLElement, opts: { delay?: number; immediate?: boolean } = {}) {
  const inners = splitLines(el);
  if (reduced) return gsap.timeline();
  gsap.set(inners, { yPercent: 108 });
  const tl = gsap.timeline({ paused: !opts.immediate, delay: opts.delay ?? 0 });
  tl.to(inners, { yPercent: 0, duration: 1.4, ease: EASE, stagger: 0.11 });
  tl.add(() => el.querySelectorAll('.line-mask').forEach((m) => ((m as HTMLElement).style.overflow = 'visible')));
  return tl;
}

// Anything already on screen when the page opens is shown at once: no one should wait to read it.
const onScreen = (el: Element) => el.getBoundingClientRect().top < innerHeight;

export function initReveals(scope: ParentNode = document) {
  scope.querySelectorAll<HTMLElement>('[data-reveal="lines"]').forEach((el) => {
    if (el.closest('[data-reveal-manual]') || onScreen(el)) return;
    const tl = revealLines(el);
    if (reduced) return;
    ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true, onEnter: () => tl.play() });
  });

  if (reduced) return;
  const fades = [...scope.querySelectorAll<HTMLElement>('[data-reveal="fade"]')];
  gsap.set(fades.filter(onScreen), { opacity: 1, y: 0 });
  ScrollTrigger.batch(fades.filter((el) => !onScreen(el)), {
    start: 'top 90%',
    once: true,
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 1.3, ease: EASE, stagger: 0.12 }),
  });
  scope.querySelectorAll<HTMLElement>('[data-draw]').forEach((el) => {
    gsap.to(el, { scaleX: 1, duration: 1.6, ease: EASE, scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
  });
  // Hairline SVG strokes (benefit icons and similar).
  scope.querySelectorAll<SVGElement>('[data-draw-svg]').forEach((svg) => {
    const paths = svg.querySelectorAll<SVGGeometryElement>('path, line, circle, rect, polyline, ellipse');
    paths.forEach((p) => { p.setAttribute('pathLength', '1'); p.style.strokeDasharray = '1'; p.style.strokeDashoffset = '1'; });
    gsap.to(paths, { strokeDashoffset: 0, duration: 1.8, ease: EASE, stagger: 0.08, scrollTrigger: { trigger: svg, start: 'top 88%', once: true } });
  });
}

export { gsap, ScrollTrigger };
