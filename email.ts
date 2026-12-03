/**
 * Sends emails through Brevo (https://www.brevo.com) using its transactional API.
 * Needs in .env:
 *   BREVO_API_KEY       - Brevo > SMTP & API > API keys
 *   BREVO_SENDER_EMAIL  - a sender you verified in Brevo > Senders, domains & IPs
 *   BREVO_SENDER_NAME   - optional, defaults to "Skill Up Chat"
 */
const BREVO_URL = process.env.BREVO_API_URL || 'https://api.brevo.com/v3/smtp/email';

export const brevoConfigured = () => !!(process.env.BREVO_API_KEY && process.env.BREVO_SENDER_EMAIL);

export async function sendEmail(opts: { to: string; toName?: string; subject: string; html: string; text: string }) {
  if (!brevoConfigured()) throw new Error('Brevo is not configured');
  const res = await fetch(BREVO_URL, {
    method: 'POST',
    headers: {
      'api-key': process.env.BREVO_API_KEY!,
      'Content-Type': 'application/json',
      accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { email: process.env.BREVO_SENDER_EMAIL, name: process.env.BREVO_SENDER_NAME || 'Skill Up Chat' },
      to: [{ email: opts.to, ...(opts.toName ? { name: opts.toName } : {}) }],
      subject: opts.subject,
      htmlContent: opts.html,
      textContent: opts.text,
      tags: ['verification'],
    }),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Brevo refused the email (${res.status}): ${body.slice(0, 300)}`);
  }
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** Black and gold verification email. */
export function verificationEmail(name: string, link: string) {
  const safeName = escapeHtml(name || 'there');
  const safeLink = escapeHtml(link);
  const html = `<!doctype html>
<html><body style="margin:0;padding:0;background:#0a0a0a;font-family:Segoe UI,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0a0a0a;padding:32px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#141414;border:1px solid #3a3120;border-radius:20px;overflow:hidden;">
        <tr><td style="height:6px;background:linear-gradient(90deg,#f7e3a1,#d4af37,#a8841f);background-color:#d4af37;"></td></tr>
        <tr><td style="padding:36px 32px 12px;text-align:center;">
          <div style="display:inline-block;width:64px;height:64px;line-height:64px;border-radius:16px;background:#d4af37;color:#0a0a0a;font-size:30px;font-weight:900;">S</div>
          <p style="margin:18px 0 0;color:#d4af37;font-size:11px;letter-spacing:4px;font-weight:700;">LEARN &middot; TEACH &middot; GROW</p>
          <h1 style="margin:8px 0 0;color:#f3f0e6;font-size:26px;">Confirm your email</h1>
        </td></tr>
        <tr><td style="padding:12px 32px 8px;color:#a39e8f;font-size:15px;line-height:24px;text-align:center;">
          Hi ${safeName}, welcome to <strong style="color:#f3f0e6;">Skill Up Chat</strong>.<br>
          Tap the button below to verify your email address and activate your account.
        </td></tr>
        <tr><td align="center" style="padding:24px 32px;">
          <a href="${safeLink}" style="display:inline-block;background:#d4af37;color:#0a0a0a;text-decoration:none;font-weight:800;font-size:16px;padding:16px 36px;border-radius:14px;">Verify my email</a>
        </td></tr>
        <tr><td style="padding:0 32px 28px;color:#7a766b;font-size:12px;line-height:18px;text-align:center;">
          Button not working? Copy this link into your browser:<br>
          <a href="${safeLink}" style="color:#d4af37;word-break:break-all;">${safeLink}</a><br><br>
          If you didn't create a Skill Up Chat account, you can ignore this email.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
  const text = `Hi ${name || 'there'},\n\nWelcome to Skill Up Chat. Open this link to verify your email address:\n${link}\n\nIf you didn't create an account, ignore this email.`;
  return { subject: 'Verify your Skill Up Chat email', html, text };
}
