/** Collections index: animated filtering and a floating specimen preview. */
import { gsap, EASE, reduced } from '../motion';

export default function collectionsIndex(root: HTMLElement) {
  const rows = [...root.querySelectorAll<HTMLElement>('.index-row')];
  const preview = root.querySelector<HTMLElement>('.preview-float');
  root.querySelectorAll<HTMLInputElement>('[data-filter] input').forEach((input) => input.addEventListener('change', () => {
    const g = input.value;
    const show = rows.filter((r) => g === 'all' || r.dataset.group === g);
    rows.forEach((r) => r.classList.toggle('is-hidden', !show.includes(r)));
    if (!reduced) gsap.fromTo(show, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.9, ease: EASE, stagger: 0.04 });
    const status = root.querySelector('[data-count]');
    if (status) status.textContent = `${show.length} materials`;
  }));
  if (!preview) return;
  let x = 0, y = 0;
  root.addEventListener('pointermove', (e) => { x = e.clientX + 170; y = e.clientY; preview.style.left = `${x}px`; preview.style.top = `${y}px`; });
  rows.forEach((r) => {
    r.addEventListener('pointerenter', () => { preview.style.backgroundImage = `url(${r.dataset.preview})`; preview.classList.add('is-on'); });
    r.addEventListener('pointerleave', () => preview.classList.remove('is-on'));
  });
}
