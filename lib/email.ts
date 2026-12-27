/**
 * Transactional email via Resend's HTTP API (free tier: 100/day).
 * Server-only: RESEND_API_KEY must never reach the browser.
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
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return false;
  const from = process.env.EMAIL_FROM ?? "NEXORA <onboarding@resend.dev>";
  const { subject, text, html } = buildInviteEmail(input);
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [input.to], subject, text, html }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
