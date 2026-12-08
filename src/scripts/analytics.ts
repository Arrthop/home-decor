/** Analytics hooks. Works with GA4 (gtag) and/or Plausible when configured in site.json. */
type Props = Record<string, string | number | boolean>;
declare global {
  interface Window { gtag?: (...a: unknown[]) => void; plausible?: (e: string, o?: { props?: Props }) => void }
}

export function track(event: 'enquiry_submit' | 'whatsapp_click' | 'phone_click' | 'shade_selected' | 'sample_request', props: Props = {}) {
  window.gtag?.('event', event, props);
  window.plausible?.(event, { props });
}

export function initAnalytics() {
  document.addEventListener('click', (e) => {
    const el = (e.target as Element).closest<HTMLElement>('[data-track]');
    if (el?.dataset.track) track(el.dataset.track as Parameters<typeof track>[0], { location: location.pathname });
  });
}
