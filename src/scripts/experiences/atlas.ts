/** Material atlas: a pinned horizontal shelf; each card opens a full-bleed plate. */
import { gsap, canPinWide, lenis } from '../motion';

interface Plate { slug: string; name: string; line: string; uses: string[]; tint: string; light: number; no: string; img: string }

export default function atlas(root: HTMLElement) {
  const track = root.querySelector<HTMLElement>('.atlas__track')!;
  const viewport = root.querySelector<HTMLElement>('.atlas__viewport')!;
  const dialog = root.querySelector<HTMLDialogElement>('[data-plate-dialog]')!;
  const data = JSON.parse(root.querySelector('[data-atlas-data]')!.textContent!) as Plate[];

  if (canPinWide()) {
    const distance = () => Math.max(0, track.scrollWidth - innerWidth);
    gsap.to(track, {
      x: () => -distance(),
      ease: 'none',
      scrollTrigger: { trigger: viewport, start: () => (viewport.offsetHeight < innerHeight - 80 ? 'center center' : 'top top+=72'), end: () => `+=${distance()}`, pin: viewport, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1 },
    });
  } else {
    document.documentElement.classList.add('no-pin');
  }

  const q = <T extends Element>(s: string) => dialog.querySelector<T>(s)!;
  let opener: HTMLElement | null = null;
  root.querySelectorAll<HTMLAnchorElement>('[data-plate]').forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      const p = data.find((d) => d.slug === card.dataset.plate)!;
      opener = card;
      const img = q<HTMLImageElement>('[data-img]');
      img.src = p.img;
      img.dataset.loupe = p.img;
      img.alt = `${p.name} specimen`;
      q('[data-no]').textContent = p.no;
      q('[data-name]').textContent = p.name;
      q('[data-line]').textContent = p.line;
      q('[data-uses]').textContent = `Used in: ${p.uses.join(', ')}`;
      q<HTMLAnchorElement>('[data-link]').href = `/collections/${p.slug}/`;
      dialog.style.setProperty('--tint', p.tint);
      dialog.style.setProperty('--light', `${180 + p.light}deg`);
      lenis?.stop();
      dialog.showModal();
    });
  });
  const close = () => dialog.close();
  q('[data-close]').addEventListener('click', close);
  dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });
  dialog.addEventListener('close', () => { lenis?.start(); opener?.focus(); });
}
