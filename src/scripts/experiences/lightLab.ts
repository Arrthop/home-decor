/** Light lab: switch the light the material is seen in; the cursor rakes a highlight across it. */
import { track } from '../analytics';

export default function lightLab(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>('[data-llab-stage]')!;
  const readout = root.querySelector<HTMLElement>('[data-llab-readout]')!;
  const buttons = [...root.querySelectorAll<HTMLButtonElement>('.llab__mood')];
  buttons.forEach((b) => b.addEventListener('click', () => {
    stage.dataset.mood = b.dataset.mood;
    buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    readout.textContent = b.querySelector('.serif')!.textContent;
    track('light_selected', { mood: b.dataset.mood! });
  }));
  stage.addEventListener('pointermove', (e) => {
    const r = stage.getBoundingClientRect();
    stage.style.setProperty('--rx', `${((e.clientX - r.left) / r.width) * 100}%`);
    stage.style.setProperty('--ry', `${((e.clientY - r.top) / r.height) * 100}%`);
  });
}
