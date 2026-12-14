import nodemailer from "nodemailer";

export async function sendPasswordResetEmail(params: {
  to: string;
  name: string;
  resetUrl: string;
  siteName?: string;
}): Promise<{ sent: boolean; provider?: "resend" | "smtp"; error?: string }> {
  const site = params.siteName || process.env.NEXT_PUBLIC_SITE_NAME || "RISX-SMS";
  const from = process.env.EMAIL_FROM || `${site} <no-reply@risxsms.pro>`;
  const subject = `${site} password reset link`;
  const text = [
    `Hi ${params.name},`,
    ``,
    `We received a request to reset your ${site} password.`,
    `Open this link within 30 minutes to choose a new password:`,
    params.resetUrl,
    ``,
    `If you did not request this, you can safely ignore this email.`,
  ].join("\n");

  const html = `
    <div style="font-family:Inter,system-ui,sans-serif;max-width:520px;margin:0 auto;padding:24px;background:#0b0d14;color:#eef0f5;border-radius:12px;">
      <h2 style="margin:0 0 12px;font-size:18px;font-weight:600;">Reset your ${site} password</h2>
      <p style="margin:0 0 16px;color:#a3a9b8;font-size:14px;line-height:1.6;">
        Hi ${params.name}, we received a request to reset your account password. This link expires in 30 minutes.
      </p>
      <p style="margin:0 0 20px;">
        <a href="${params.resetUrl}" style="display:inline-block;padding:10px 18px;background:#3b82f6;color:#ffffff;text-decoration:none;border-radius:8px;font-size:14px;font-weight:500;">
          Reset password
        </a>
      </p>
      <p style="margin:0;color:#7a8296;font-size:12px;word-break:break-all;">
        Or copy this URL: ${params.resetUrl}
      </p>
    </div>
  `;

  if (process.env.RESEND_API_KEY) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [params.to],
          subject,
          text,
          html,
        }),
      });
      if (!res.ok) {
        const body = await res.text();
        return { sent: false, provider: "resend", error: body };
      }
      return { sent: true, provider: "resend" };
    } catch (err) {
      return {
        sent: false,
        provider: "resend",
        error: err instanceof Error ? err.message : "Resend request failed",
      };
    }
  }

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const port = Number(process.env.SMTP_PORT || 587);
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
      await transporter.sendMail({ from, to: params.to, subject, text, html });
      return { sent: true, provider: "smtp" };
    } catch (err) {
      return {
        sent: false,
        provider: "smtp",
        error: err instanceof Error ? err.message : "SMTP send failed",
      };
    }
  }

  return { sent: false, error: "No email provider configured" };
}
