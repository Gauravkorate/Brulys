import nodemailer from "nodemailer";

function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim() || "";
  const portRaw = process.env.SMTP_PORT?.trim() || "587";
  const port = Number(portRaw);
  const secure = process.env.SMTP_SECURE === "true" || port === 465;
  const user = process.env.SMTP_USER?.trim() || "";
  const pass = process.env.SMTP_PASS?.trim() || "";
  const from =
    process.env.SMTP_FROM?.trim() ||
    (user ? `BRULYS <${user}>` : "BRULYS <no-reply@brulys.app>");

  return {
    host,
    port: Number.isFinite(port) && port > 0 ? port : 587,
    secure,
    user,
    pass,
    from,
  };
}

export function isEmailConfigured(): boolean {
  const cfg = getSmtpConfig();
  return Boolean(cfg.host && cfg.user && cfg.pass);
}

export type OtpDeliveryResult = {
  delivered: boolean;
  mode: "email" | "dev-console";
};

export async function sendSignupOtpEmail(params: {
  to: string;
  otp: string;
  expiresInMinutes?: number;
}): Promise<OtpDeliveryResult> {
  const expiresInMinutes = params.expiresInMinutes ?? 5;
  const cfg = getSmtpConfig();

  if (!isEmailConfigured()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Email delivery is not configured");
    }

    console.info(
      `[DEV ONLY] SMTP not configured. OTP for ${params.to}: ${params.otp}`,
    );

    return {
      delivered: false,
      mode: "dev-console",
    };
  }

  const transporter = nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
  });

  const subject = `${params.otp} is your BRULYS verification code`;
  const text = [
    "Welcome to BRULYS!",
    "",
    `Your 6-digit verification code is: ${params.otp}`,
    "",
    `This code expires in ${expiresInMinutes} minutes. If you didn't request this, you can safely ignore this email.`,
  ].join("\n");

  const html = `
    <div style="font-family: Arial, Helvetica, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; background: #f6f8f5; color: #1e2923; border-radius: 16px;">
      <p style="margin: 0 0 8px; font-size: 12px; font-weight: 800; letter-spacing: 0.12em; color: #39786b;">BRULYS</p>
      <h1 style="margin: 0 0 12px; font-size: 22px; color: #1e2923;">Verify your email</h1>
      <p style="margin: 0 0 20px; font-size: 15px; line-height: 1.6; color: #4b5563;">
        Use the 6-digit code below to finish creating your BRULYS account:
      </p>
      <div style="padding: 16px; border-radius: 12px; background: #ffffff; border: 1px solid #d5ded2; text-align: center; font-size: 30px; font-weight: 800; letter-spacing: 0.25em; color: #263f32;">
        ${params.otp}
      </div>
      <p style="margin: 20px 0 0; font-size: 13px; line-height: 1.6; color: #5b6860;">
        This code expires in ${expiresInMinutes} minutes. If you didn&apos;t sign up for BRULYS, you can safely ignore this email.
      </p>
    </div>
  `;

  await transporter.sendMail({
    from: cfg.from,
    to: params.to,
    subject,
    text,
    html,
  });

  return {
    delivered: true,
    mode: "email",
  };
}
