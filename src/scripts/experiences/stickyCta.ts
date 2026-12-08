/** Sticky "Order samples / Request a quote" bar after the hero has passed. */
export default function stickyCta(el: HTMLElement) {
  const sentinel = document.querySelector('[data-cta-sentinel]');
  const end = document.querySelector('.site-footer');
  if (!sentinel) return;
  let past = false, atEnd = false;
  const sync = () => el.classList.toggle('is-on', past && !atEnd);
  new IntersectionObserver(([e]) => { past = !e.isIntersecting && e.boundingClientRect.top < 0; sync(); }).observe(sentinel);
  if (end) new IntersectionObserver(([e]) => { atEnd = e.isIntersecting; sync(); }).observe(end);
}
