// POST /api/contact: emails the contact form via Cloudflare Email Service.
// Set in Cloudflare Pages > Settings > Variables and Secrets:
//   CF_ACCOUNT_ID, CONTACT_TO, CONTACT_FROM, EMAIL_API_TOKEN (secret)

const FIELDS = [
  ['name', 'Name', 100],
  ['business', 'Business', 150],
  ['phone', 'Phone', 50],
  ['email', 'Email', 200],
  ['country', 'Country', 50],
  ['records', 'Records held', 50],
  ['notes', 'Notes', 5000],
];
const REQUIRED = ['name', 'business', 'phone', 'country'];

export async function onRequestPost({ request, env }) {
  // Browsers without JavaScript post the form directly and need a readable page.
  const wantsJson = (request.headers.get('Accept') || '').includes('application/json');
  const reply = (status, message) => wantsJson
    ? Response.json({ ok: status === 200, message }, { status })
    : new Response(`${message}\n\nUse your browser's back button to return to the site.`, {
        status, headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
  const thanks = () => reply(200, "Thanks. We've got your request and will be in touch within one working day.");

  let form;
  try { form = await request.formData(); } catch { return reply(400, 'Invalid form data.'); }

  // Honeypot: people never see this field, bots fill it in.
  if (form.get('website')) return thanks();

  const data = {};
  for (const [key, , max] of FIELDS) {
    let value = String(form.get(key) ?? '').trim().slice(0, max);
    if (key !== 'notes') value = value.replace(/\s+/g, ' ');
    data[key] = value;
  }
  const needs = form.getAll('need').slice(0, 10).map(n => String(n).slice(0, 60));

  if (REQUIRED.some(k => !data[k]) || !needs.length) {
    return reply(400, 'Please fill in your name, business, phone and country, and pick at least one option.');
  }
  if (data.email && !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(data.email)) {
    return reply(400, 'Please check your email address.');
  }

  const failed = () => reply(502, "Sorry, your request didn't send. Please try again, or message us on WhatsApp: +263 77 497 4660.");
  const { CF_ACCOUNT_ID, EMAIL_API_TOKEN, CONTACT_TO, CONTACT_FROM } = env;
  if (!CF_ACCOUNT_ID || !EMAIL_API_TOKEN || !CONTACT_TO || !CONTACT_FROM) {
    console.error('Contact form: missing environment variables');
    return failed();
  }

  const text = [
    ...FIELDS.filter(([k]) => k !== 'notes' && data[k]).map(([k, label]) => `${label}: ${data[k]}`),
    `Help with: ${needs.join(', ')}`,
    ...(data.notes ? ['', 'Notes:', data.notes] : []),
  ].join('\n');

  try {
    const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${CF_ACCOUNT_ID}/email/sending/send`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${EMAIL_API_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: CONTACT_TO,
        from: CONTACT_FROM,
        ...(data.email && { reply_to: data.email }),
        subject: `Free check request: ${data.name}, ${data.business}`,
        text,
      }),
    });
    const body = await res.json();
    const accepted = (body.result?.delivered?.length || 0) + (body.result?.queued?.length || 0);
    if (!res.ok || !body.success || !accepted) {
      console.error('Contact form: send failed', res.status, JSON.stringify(body.errors));
      return failed();
    }
  } catch (e) {
    console.error('Contact form: send error', e.message);
    return failed();
  }
  return thanks();
}
