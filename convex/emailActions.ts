import { internalAction } from "./_generated/server";
import { v } from "convex/values";

/** HTML-encode a string to prevent injection into email templates. */
function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#x27;");
}

async function sendBrevoEmail(args: {
  to: string;
  subject: string;
  html: string;
}): Promise<void> {
  const brevoApiKey = process.env.BREVO_API_KEY;
  if (!brevoApiKey) {
    console.error(
      "[Email] BREVO_API_KEY is not set. Add it via Convex dashboard > Settings > Environment Variables."
    );
    return;
  }

  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  if (!senderEmail) {
    console.error(
      "[Email] BREVO_SENDER_EMAIL is not set. Add it via Convex dashboard > Settings > Environment Variables."
    );
    return;
  }

  try {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": brevoApiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: "JustzRoyale", email: senderEmail },
        to: [{ email: args.to }],
        subject: args.subject,
        htmlContent: args.html,
      }),
    });

    const body = await response.text();
    if (!response.ok) {
      console.error("[Email] Brevo error:", response.status, body);
    } else {
      console.log("[Email] Email dispatched to:", args.to);
    }
  } catch (err) {
    console.error("[Email] Fetch error:", err);
  }
}

function buildEmailShell(bodyContent: string): string {
  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>JustzRoyale</title>
</head>
<body style="margin:0;padding:0;background:#0f1118;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0f1118;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="520" cellpadding="0" cellspacing="0" style="background:#1a1d2e;border-radius:16px;border:1px solid #2a2d3e;overflow:hidden;">
          <tr>
            <td align="center" style="padding:32px 40px 24px;background:linear-gradient(135deg,#1a1d2e 0%,#0f1118 100%);">
              <div style="font-size:48px;margin-bottom:8px;">🎰</div>
              <h1 style="margin:0;color:#C9A84C;font-size:28px;font-weight:800;letter-spacing:1px;">JustzRoyale</h1>
              <p style="margin:4px 0 0;color:#666;font-size:13px;">Sosyal Casino Platformu</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 40px;">
              ${bodyContent}
            </td>
          </tr>
          <tr>
            <td style="padding:20px 40px;border-top:1px solid #2a2d3e;background:#141620;">
              <p style="margin:0;color:#555;font-size:12px;text-align:center;">
                &copy; 2025 JustzRoyale &middot; Sosyal Casino Platformu<br>
                <span style="color:#444;">Spam klasörünü kontrol etmeyi unutmayın.</span>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/**
 * Send email verification code via Brevo.
 * OTP is NOT logged — only a dispatch confirmation is written to logs.
 */
export const sendVerificationEmail = internalAction({
  args: {
    email: v.string(),
    username: v.string(),
    code: v.string(),
  },
  handler: async (_ctx, args) => {
    // Safe: only log that a dispatch happened, never the code itself
    console.log(`[Email] Verification email dispatched to: ${args.email}`);

    const safeUsername = escapeHtml(args.username);
    const safeCode = escapeHtml(args.code);

    const body = `
      <p style="margin:0 0 8px;color:#999;font-size:14px;">Merhaba, <strong style="color:#fff;">${safeUsername}</strong>!</p>
      <h2 style="margin:0 0 20px;color:#fff;font-size:22px;font-weight:700;">Email Adresinizi Doğrulayın</h2>
      <p style="margin:0 0 28px;color:#aaa;font-size:14px;line-height:1.6;">
        JustzRoyale hesabınızı aktif etmek için aşağıdaki 6 haneli doğrulama kodunu girin.
        Bu kod <strong style="color:#C9A84C;">15 dakika</strong> geçerlidir.
      </p>
      <div style="background:#0f1118;border:2px solid #C9A84C;border-radius:12px;padding:24px;text-align:center;margin:0 0 28px;">
        <p style="margin:0 0 8px;color:#888;font-size:12px;text-transform:uppercase;letter-spacing:2px;">Doğrulama Kodunuz</p>
        <div style="font-size:40px;font-weight:900;letter-spacing:12px;color:#C9A84C;font-family:monospace;">${safeCode}</div>
      </div>
      <p style="margin:0;color:#666;font-size:12px;line-height:1.6;">
        Bu emaili siz talep etmediyseniz güvenle görmezden gelebilirsiniz.
      </p>`;

    await sendBrevoEmail({
      to: args.email,
      subject: `JustzRoyale - Email Doğrulama Kodunuz`,
      html: buildEmailShell(body),
    });
  },
});

/**
 * Send password reset code via Brevo.
 * OTP is NOT logged.
 */
export const sendPasswordResetEmail = internalAction({
  args: {
    email: v.string(),
    username: v.string(),
    code: v.string(),
  },
  handler: async (_ctx, args) => {
    console.log(`[Email] Password reset email dispatched to: ${args.email}`);

    const safeUsername = escapeHtml(args.username);
    const safeCode = escapeHtml(args.code);

    const body = `
      <p style="margin:0 0 8px;color:#999;font-size:14px;">Merhaba, <strong style="color:#fff;">${safeUsername}</strong>!</p>
      <h2 style="margin:0 0 20px;color:#fff;font-size:22px;font-weight:700;">Şifre Sıfırlama</h2>
      <p style="margin:0 0 28px;color:#aaa;font-size:14px;line-height:1.6;">
        Şifrenizi sıfırlamak için aşağıdaki 6 haneli kodu kullanın.
        Bu kod <strong style="color:#C9A84C;">15 dakika</strong> geçerlidir.
      </p>
      <div style="background:#0f1118;border:2px solid #C9A84C;border-radius:12px;padding:24px;text-align:center;margin:0 0 28px;">
        <p style="margin:0 0 8px;color:#888;font-size:12px;text-transform:uppercase;letter-spacing:2px;">Sıfırlama Kodunuz</p>
        <div style="font-size:40px;font-weight:900;letter-spacing:12px;color:#C9A84C;font-family:monospace;">${safeCode}</div>
      </div>
      <p style="margin:0;color:#666;font-size:12px;line-height:1.6;">
        Bu emaili siz talep etmediyseniz lütfen hesabınızın güvenliğini kontrol edin.
      </p>`;

    await sendBrevoEmail({
      to: args.email,
      subject: `JustzRoyale - Şifre Sıfırlama Kodunuz`,
      html: buildEmailShell(body),
    });
  },
});
