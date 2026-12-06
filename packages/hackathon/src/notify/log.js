// The log adapter (HK-5): used whenever RESEND_API_KEY is not set (tests, local, a preview without a key). Nothing
// leaves the app; the outbox marks the row held, so the admin can read it on the Emails page.
export const log = () => ({ name: 'log', held: true, async send() { return null; } });
