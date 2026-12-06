// The Resend adapter (HK-5): its HTTP API through plain fetch, no package. A mailer is { name, send({ to, subject,
// text, replyTo }) -> { id } }; send throws when the provider refuses, and the outbox marks the row failed. A ZeptoMail
// adapter is one more file of this shape, named in outbox.js's ADAPTERS.
export const resend = ({ apiKey, from }) => ({
  name: 'resend',
  async send({ to, subject, text, replyTo }) {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [to], subject, text, ...(replyTo ? { reply_to: replyTo } : {}) }),
      signal: AbortSignal.timeout(10000),
    });
    const out = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`Resend ${r.status}: ${out.message || out.name || r.statusText}`);
    return { id: out.id ?? null };
  },
});
