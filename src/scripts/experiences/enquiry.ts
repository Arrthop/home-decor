/** Enquiry form: zod validation, shade pre-fill, email endpoint or WhatsApp. */
import { enquirySchema, enquiryText } from '../../lib/enquiry-schema';
import site from '../../content/site.json';
import { track } from '../analytics';

export default function enquiry(form: HTMLElement) {
  const el = form as HTMLFormElement;
  const params = new URLSearchParams(location.search);
  const shades = params.get('shades');
  const material = params.get('material');
  const shadesInput = el.querySelector<HTMLInputElement>('[name="shades"]')!;
  const interest = el.querySelector<HTMLSelectElement>('[name="interest"]')!;
  if (shades) { shadesInput.value = shades.replace(/,/g, ', '); interest.value = 'Brick Cladding'; }
  if (material) { const o = [...interest.options].find((x) => x.dataset.slug === material); if (o) interest.value = o.value; }
  if (params.get('intent') === 'quote') el.querySelector<HTMLInputElement>('[name="intent"][value="quote"]')!.checked = true;

  const success = document.querySelector<HTMLElement>('[data-form-success]')!;
  const failure = document.querySelector<HTMLElement>('[data-form-error]')!;
  const status = el.querySelector<HTMLElement>('[data-status]')!;
  const endpoint = (import.meta.env.PUBLIC_ENQUIRY_ENDPOINT as string | undefined) || site.enquiry.endpoint;

  const clearErrors = () => el.querySelectorAll<HTMLElement>('.field').forEach((f) => {
    f.removeAttribute('data-invalid');
    f.querySelector('input, select, textarea')?.removeAttribute('aria-invalid');
    const err = f.querySelector('.field__error');
    if (err) err.textContent = '';
  });

  el.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearErrors();
    const data = Object.fromEntries(new FormData(el)) as Record<string, string>;
    const parsed = enquirySchema.safeParse(data);
    if (!parsed.success) {
      let firstBad: HTMLElement | null = null;
      for (const issue of parsed.error.issues) {
        const name = String(issue.path[0]);
        const field = el.querySelector<HTMLElement>(`[data-field="${name}"]`);
        if (!field) continue;
        field.setAttribute('data-invalid', '');
        const control = field.querySelector<HTMLElement>('input, select, textarea')!;
        control.setAttribute('aria-invalid', 'true');
        field.querySelector('.field__error')!.textContent = issue.message;
        firstBad ??= control;
      }
      status.textContent = 'Please check the highlighted fields.';
      firstBad?.focus();
      return;
    }
    const body = parsed.data;
    track('enquiry_submit', { intent: body.intent, material: body.interest });
    if (body.shades) track('sample_request', { shades: body.shades });

    if (!endpoint) {
      window.open(`${site.contact.whatsappHref}?text=${encodeURIComponent(enquiryText(body))}`, '_blank', 'noopener');
      track('whatsapp_click', { location: 'enquiry' });
      el.hidden = true;
      success.classList.add('is-on');
      success.focus();
      return;
    }
    status.textContent = 'Sending...';
    try {
      const res = await fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      if (!res.ok) throw new Error(String(res.status));
      el.hidden = true;
      success.classList.add('is-on');
      success.focus();
    } catch {
      status.textContent = '';
      failure.classList.add('is-on');
      failure.querySelector<HTMLAnchorElement>('a')!.href = `${site.contact.whatsappHref}?text=${encodeURIComponent(enquiryText(body))}`;
      failure.focus();
    }
  });
}
