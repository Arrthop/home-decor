/**
 * Optional serverless endpoint that emails an enquiry. Not used on GitHub
 * Pages (static). Deploy on Cloudflare Pages (this file is a Pages Function)
 * and set PUBLIC_ENQUIRY_ENDPOINT=/api/enquiry at build time.
 *
 * Env: RESEND_API_KEY, ENQUIRY_TO (business inbox), ENQUIRY_FROM (verified sender).
 */
import { enquirySchema, enquiryText } from '../../src/lib/enquiry-schema';

interface Env { RESEND_API_KEY: string; ENQUIRY_TO: string; ENQUIRY_FROM: string }

export const onRequestPost = async ({ request, env }: { request: Request; env: Env }) => {
  const parsed = enquirySchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return Response.json({ ok: false, issues: parsed.error.issues }, { status: 422 });
  const e = parsed.data;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      from: env.ENQUIRY_FROM,
      to: env.ENQUIRY_TO,
      reply_to: e.email,
      subject: `${e.intent === 'samples' ? 'Sample order' : 'Quote request'}: ${e.interest}${e.shades ? ` (${e.shades})` : ''}`,
      text: enquiryText(e).replace(/\*/g, ''),
    }),
  });
  return Response.json({ ok: res.ok }, { status: res.ok ? 200 : 502 });
};
