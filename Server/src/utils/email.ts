import nodemailer, { type Transporter } from "nodemailer";
import config from "../config/index.js";

export interface SendEmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

let transporter: Transporter | null = null;

const getTransporter = (): Transporter | null => {
  if (!config.smtp_user || !config.smtp_password) {
    return null;
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.smtp_host,
      port: config.smtp_port,
      secure: config.smtp_secure,
      auth: {
        user: config.smtp_user,
        pass: config.smtp_password,
      },
    });
  }

  return transporter;
};

export const sendEmail = async (options: SendEmailOptions): Promise<void> => {
  const mailer = getTransporter();

  if (!mailer) {
    console.warn(
      "[email] SMTP is not configured. Email was not sent.",
      { to: options.to, subject: options.subject, text: options.text },
    );
    return;
  }

  await mailer.sendMail({
    from: config.email_sender,
    to: options.to,
    subject: options.subject,
    html: options.html,
    text: options.text,
  });
};

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const layout = (title: string, body: string): string => `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f4f7fb;font-family:Arial,Helvetica,sans-serif;color:#1f2937;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;padding:32px;">
      <tr>
        <td>
          <h2 style="margin:0 0 16px;font-size:22px;color:#0f766e;">${escapeHtml(title)}</h2>
          ${body}
          <p style="margin:24px 0 0;font-size:12px;color:#6b7280;">
            If you did not request this email, you can safely ignore it.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;

const button = (url: string, label: string): string =>
  `<p style="margin:24px 0;"><a href="${url}" style="display:inline-block;background:#0f766e;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-weight:bold;">${escapeHtml(label)}</a></p>`;

const linkFallback = (url: string): string =>
  `<p style="font-size:13px;color:#4b5563;word-break:break-all;">Or copy this link into your browser:<br />${url}</p>`;

const codeBlock = (code: string): string =>
  `<p style="margin:24px 0;padding:16px 12px;background:#f0fdfa;border:1px solid #99f6e4;border-radius:12px;text-align:center;font-family:'Courier New',Courier,monospace;font-size:32px;font-weight:bold;letter-spacing:10px;color:#0f766e;">${escapeHtml(code)}</p>`;

export const buildPasswordResetUrl = (token: string): string =>
  `${config.clientUrl.replace(/\/$/, "")}/reset-password?token=${encodeURIComponent(token)}`;

export const sendVerificationEmail = async (
  user: { name: string; email: string },
  otp: string,
): Promise<void> => {
  await sendEmail({
    to: user.email,
    subject: `${otp} is your ${config.app_name} verification code`,
    html: layout(
      "Verify your email",
      `<p>Hi ${escapeHtml(user.name)},</p>
       <p>Thanks for signing up for ${escapeHtml(config.app_name)}. Enter this code to verify your email address and activate your account.</p>
       ${codeBlock(otp)}
       <p style="font-size:13px;color:#4b5563;">This code expires in ${config.email_verification_expires_in_minutes} minutes and can be used once.</p>`,
    ),
    text: `Hi ${user.name},\n\nYour ${config.app_name} verification code is: ${otp}\n\nEnter it on the verification page. This code expires in ${config.email_verification_expires_in_minutes} minutes and can be used once.`,
  });
};

export const sendPasswordResetEmail = async (
  user: { name: string; email: string },
  token: string,
): Promise<void> => {
  const url = buildPasswordResetUrl(token);

  await sendEmail({
    to: user.email,
    subject: `Reset your ${config.app_name} password`,
    html: layout(
      "Reset your password",
      `<p>Hi ${escapeHtml(user.name)},</p>
       <p>We received a request to reset the password for your account.</p>
       ${button(url, "Reset password")}
       ${linkFallback(url)}
       <p style="font-size:13px;color:#4b5563;">This link expires in ${config.password_reset_expires_in_minutes} minutes. If you did not request a reset, no action is needed.</p>`,
    ),
    text: `Hi ${user.name},\n\nReset your ${config.app_name} password by opening:\n${url}\n\nThis link expires in ${config.password_reset_expires_in_minutes} minutes.`,
  });
};
