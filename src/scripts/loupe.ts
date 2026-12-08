/**
 * The loupe: a brass ring that follows a fine pointer. Over [data-loupe]
 * images it magnifies the texture beneath it; over [data-cursor] it becomes a
 * quiet label. On touch, a long press on a texture shows the same macro view
 * above the finger. The system cursor is never hidden on touch devices.
 */
const ZOOM = 3;

function magnify(ring: HTMLElement, img: HTMLImageElement, x: number, y: number) {
  const r = img.getBoundingClientRect();
  const src = img.dataset.loupe || img.currentSrc || img.src;
  // object-fit: cover → work out the drawn image size.
  const nw = img.naturalWidth || r.width, nh = img.naturalHeight || r.height;
  const scale = Math.max(r.width / nw, r.height / nh);
  const dw = nw * scale, dh = nh * scale;
  const ox = (r.width - dw) / 2, oy = (r.height - dh) / 2;
  const size = ring.offsetWidth;
  const px = (x - r.left - ox) * ZOOM, py = (y - r.top - oy) * ZOOM;
  ring.style.backgroundImage = `url("${src}")`;
  ring.style.backgroundSize = `${dw * ZOOM}px ${dh * ZOOM}px`;
  ring.style.backgroundPosition = `${-px + size / 2}px ${-py + size / 2}px`;
}

export function initLoupe() {
  const ring = document.querySelector<HTMLElement>('.loupe');
  if (!ring) return;
  const label = ring.querySelector<HTMLElement>('.loupe__label')!;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (fine) {
    document.documentElement.classList.add('has-loupe');
    let x = -100, y = -100, cx = x, cy = y, raf = 0;
    let over: HTMLImageElement | null = null;
    const tick = () => {
      cx += (x - cx) * 0.22; cy += (y - cy) * 0.22;
      ring.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      if (over) magnify(ring, over, cx, cy);
      raf = Math.abs(x - cx) + Math.abs(y - cy) > 0.3 ? requestAnimationFrame(tick) : 0;
    };
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      x = e.clientX; y = e.clientY;
      ring.classList.add('is-visible');
      const t = e.target as Element;
      const img = t.closest<HTMLImageElement>('img[data-loupe]');
      const lab = t.closest<HTMLElement>('[data-cursor]');
      over = img;
      ring.classList.toggle('is-magnifying', !!img);
      if (!img) ring.style.backgroundImage = '';
      ring.classList.toggle('is-labelled', !img && !!lab);
      label.textContent = !img && lab ? lab.dataset.cursor ?? '' : '';
      if (!raf) raf = requestAnimationFrame(tick);
    }, { passive: true });
    document.addEventListener('pointerleave', () => ring.classList.remove('is-visible'));
    return;
  }

  // Touch: long-press or drag over a texture.
  let timer = 0, active: HTMLImageElement | null = null;
  const show = (img: HTMLImageElement, t: Touch) => {
    active = img;
    ring.classList.add('is-visible', 'is-magnifying', 'loupe--touch');
    ring.style.transform = `translate3d(${t.clientX}px, ${t.clientY}px, 0)`;
    magnify(ring, img, t.clientX, t.clientY);
  };
  document.addEventListener('touchstart', (e) => {
    const img = (e.target as Element).closest<HTMLImageElement>('img[data-loupe]');
    if (!img) return;
    const t = e.touches[0];
    timer = window.setTimeout(() => show(img, t), 380);
  }, { passive: true });
  document.addEventListener('touchmove', (e) => {
    const t = e.touches[0];
    if (!active) { clearTimeout(timer); return; }
    e.preventDefault();
    ring.style.transform = `translate3d(${t.clientX}px, ${t.clientY}px, 0)`;
    magnify(ring, active, t.clientX, t.clientY);
  }, { passive: false });
  const end = () => { clearTimeout(timer); active = null; ring.classList.remove('is-visible', 'is-magnifying', 'loupe--touch'); };
  document.addEventListener('touchend', end);
  document.addEventListener('touchcancel', end);
  document.addEventListener('contextmenu', (e) => { if ((e.target as Element).closest('img[data-loupe]')) e.preventDefault(); });
}
