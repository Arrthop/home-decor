/** Shade Lab: choose, mix and lay up to three shades on a live wall. */
import { BrickWall, webglAvailable, atlasFor, type Bond } from '../../lib/wall';
import shadeData from '../../content/shades.json';
import { track } from '../analytics';

const MORTAR: Record<string, { rgb: [number, number, number]; joint: number }> = {
  light: { rgb: [0.84, 0.81, 0.75], joint: 10 },
  dark: { rgb: [0.27, 0.25, 0.23], joint: 10 },
  none: { rgb: [0.16, 0.14, 0.13], joint: 2.2 },
};
const BOND: Record<Bond, number> = { running: 0, stack: 1, mixed: 2 };
const ROWS: Record<string, number> = { close: 9, wall: 18, facade: 34 };
// Height of the stage in metres at each distance: rows x 70 mm.
const metres = (rows: number) => rows * 0.07;

export default function shadeLab(root: HTMLElement) {
  const stage = root.querySelector<HTMLElement>('[data-lab-stage]')!;
  const canvas = stage.querySelector('canvas')!;
  const fallback = root.querySelector<HTMLElement>('[data-lab-fallback]')!;
  const chips = [...root.querySelectorAll<HTMLButtonElement>('.chip')];
  const readout = root.querySelector<HTMLElement>('[data-readout]')!;
  const selection = root.querySelector<HTMLElement>('[data-selection]')!;
  const order = root.querySelector<HTMLAnchorElement>('[data-order]')!;
  const mixBox = root.querySelector<HTMLInputElement>('[data-control="mix"]')!;
  const byId = new Map(shadeData.map((s) => [s.id, s]));

  let selected: string[] = [chips.find((c) => c.getAttribute('aria-pressed') === 'true')!.dataset.shade!];
  const params = new URLSearchParams(location.search);
  const fromUrl = params.get('shade');
  if (fromUrl && byId.has(fromUrl)) selected = [fromUrl];

  let wall: BrickWall | null = null;
  if (webglAvailable()) {
    wall = new BrickWall(canvas, { mode: 'lab', rows: ROWS.wall, atlas: atlasFor() });
    wall.ready.then(() => { canvas.style.opacity = '1'; fallback.style.opacity = '0'; });
    canvas.style.opacity = '0';
    canvas.style.transition = 'opacity 1.2s';
  } else {
    canvas.remove();
  }

  const scale = root.querySelector<HTMLElement>('[data-scale]')!;
  const setScale = (rows: number) => scale.style.setProperty('--w', `${(1 / metres(rows)) * stage.clientHeight}px`);
  setScale(ROWS.wall);
  new ResizeObserver(() => setScale(ROWS[(root.querySelector<HTMLInputElement>('[data-control="scene"] input:checked')!).value])).observe(stage);

  stage.addEventListener('pointermove', (e) => {
    const r = stage.getBoundingClientRect();
    wall?.pointAt((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
  });

  const render = () => {
    const list = selected.map((id) => byId.get(id)!);
    chips.forEach((c) => {
      const i = selected.indexOf(c.dataset.shade!);
      c.setAttribute('aria-pressed', String(i >= 0));
      c.querySelector('.chip__order')!.textContent = mixBox.checked && i >= 0 ? String(i + 1) : '';
    });
    const idx = list.map((s) => s.atlasIndex);
    wall?.set('uS0', idx[0]);
    wall?.set('uS1', idx[1] ?? idx[0]);
    wall?.set('uS2', idx[2] ?? idx[0]);
    wall?.set('uCount', list.length);
    fallback.style.backgroundImage = `url(${list[0].texture}.webp)`;
    const names = list.map((s) => `${s.code}, ${s.name}`).join(' + ');
    readout.textContent = names;
    selection.textContent = `Selected: ${names}`;
    order.href = `/contact/?shades=${encodeURIComponent(list.map((s) => s.code).join(','))}#enquiry`;
  };

  const choose = (id: string) => {
    if (mixBox.checked) {
      if (selected.includes(id)) { if (selected.length > 1) selected = selected.filter((s) => s !== id); }
      else selected = [...selected, id].slice(-3);
    } else {
      selected = [id];
    }
    track('shade_selected', { shade: byId.get(id)!.code });
    render();
  };

  chips.forEach((chip) => chip.addEventListener('click', () => choose(chip.dataset.shade!)));

  // Arrow keys move focus across visible chips (roving tabindex); Enter/Space choose.
  root.querySelector('[data-chips]')!.addEventListener('keydown', (e) => {
    const ev = e as KeyboardEvent;
    const visible = chips.filter((c) => !c.closest('li')!.hidden);
    const i = visible.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    const cols = getComputedStyle(root.querySelector('[data-chips]')!).gridTemplateColumns.split(' ').length;
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols, Home: -i, End: visible.length - 1 - i }[ev.key];
    if (step === undefined) return;
    ev.preventDefault();
    const next = visible[Math.max(0, Math.min(visible.length - 1, i + step))];
    visible.forEach((c) => (c.tabIndex = -1));
    next.tabIndex = 0;
    next.focus();
  });

  root.querySelectorAll<HTMLInputElement>('[data-control="series"] input').forEach((input) => input.addEventListener('change', () => {
    const s = input.value;
    chips.forEach((c) => (c.closest('li')!.hidden = s !== 'all' && c.dataset.series !== s));
    const visible = chips.filter((c) => !c.closest('li')!.hidden);
    selected = selected.filter((id) => visible.some((c) => c.dataset.shade === id));
    if (!selected.length) selected = [visible[0].dataset.shade!];
    chips.forEach((c) => (c.tabIndex = c.dataset.shade === selected[0] ? 0 : -1));
    render();
  }));
  const initial = root.dataset.series;
  if (initial && initial !== 'all') chips.forEach((c) => (c.closest('li')!.hidden = c.dataset.series !== initial));

  mixBox.addEventListener('change', () => { if (!mixBox.checked) selected = selected.slice(0, 1); render(); });

  root.querySelectorAll<HTMLInputElement>('[data-control="mortar"] input').forEach((input) => input.addEventListener('change', () => {
    const m = MORTAR[input.value];
    wall?.setMortar(m.rgb);
    wall?.set('uJoint', m.joint);
  }));
  root.querySelectorAll<HTMLInputElement>('[data-control="bond"] input').forEach((input) => input.addEventListener('change', () => {
    wall?.set('uBond', BOND[input.value as Bond]);
  }));
  root.querySelectorAll<HTMLInputElement>('[data-control="scene"] input').forEach((input) => input.addEventListener('change', () => {
    wall?.set('uRows', ROWS[input.value]);
    setScale(ROWS[input.value]);
  }));

  order.addEventListener('click', () => track('sample_request', { shades: selected.map((id) => byId.get(id)!.code).join(',') }));
  render();
}
