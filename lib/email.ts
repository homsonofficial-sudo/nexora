/**
 * Transactional email, server-only (API keys must never reach the browser).
 * Primary: Brevo (free tier 300/day, single verified sender, no domain
 * needed). Fallback: Resend (free tier 100/day; test sender only delivers
 * to the account owner until a domain is verified).
 * Returns false when email is not configured or delivery fails, so
 * callers can fall back to sharing the invite link manually.
 */

export type InviteEmail = {
  to: string;
  workspaceName: string;
  inviterEmail: string;
  role: string;
  inviteUrl: string;
};

export function buildInviteEmail(input: InviteEmail) {
  const subject = `You have been invited to ${input.workspaceName} on NEXORA`;
  const text = [
    `${input.inviterEmail} invited you to join the "${input.workspaceName}" workspace on NEXORA as a ${input.role}.`,
    "",
    `Accept the invitation: ${input.inviteUrl}`,
    "",
    "The link expires in 7 days and only works for this email address.",
    "If you were not expecting this, you can ignore this email.",
  ].join("\n");
  const html = `<div style="font-family:Inter,system-ui,sans-serif;color:#171C2B;max-width:520px;margin:0 auto;padding:32px 24px">
  <p style="font-weight:600;letter-spacing:.02em">NEXORA</p>
  <h1 style="font-size:20px;margin:16px 0 8px">Join ${escapeHtml(input.workspaceName)}</h1>
  <p style="color:#64748B;line-height:1.6">${escapeHtml(input.inviterEmail)} invited you to join the <strong>${escapeHtml(input.workspaceName)}</strong> workspace as a ${escapeHtml(input.role)}.</p>
  <p style="margin:24px 0"><a href="${input.inviteUrl}" style="background:#635BEB;color:#fff;text-decoration:none;padding:10px 18px;border-radius:10px;font-weight:500">Accept invitation</a></p>
  <p style="color:#64748B;font-size:13px;line-height:1.6">The link expires in 7 days and only works for this email address. If you were not expecting this, you can ignore this email.</p>
</div>`;
  return { subject, text, html };
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export async function sendInviteEmail(input: InviteEmail): Promise<boolean> {
  const { subject, text, html } = buildInviteEmail(input);
  if (process.env.BREVO_API_KEY) {
    return sendViaBrevo(input.to, subject, text, html);
  }
  if (process.env.RESEND_API_KEY) {
    return sendViaResend(input.to, subject, text, html);
  }
  return false;
}

async function sendViaBrevo(
  to: string,
  subject: string,
  text: string,
  html: string,
): Promise<boolean> {
  const senderEmail = process.env.EMAIL_FROM_ADDRESS;
  if (!senderEmail) return false;
  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": process.env.BREVO_API_KEY as string,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: process.env.EMAIL_FROM_NAME ?? "NEXORA", email: senderEmail },
        to: [{ email: to }],
        subject,
        textContent: text,
        htmlContent: html,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function sendViaResend(
  to: string,
  subject: string,
  text: string,
  html: string,
): Promise<boolean> {
  const from = process.env.EMAIL_FROM ?? "NEXORA <onboarding@resend.dev>";
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [to], subject, text, html }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
