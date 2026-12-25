import { createTransport } from "nodemailer";

type Message = { to: string; subject: string; text: string };

const isLocal = (host: string) => ["localhost", "127.0.0.1"].includes(host);

// SMTP (Nodemailer) is used when SMTP_HOST is set, otherwise the Resend API.
export function mailEnabled() {
  try {
    const origin = new URL(process.env.APP_ORIGIN ?? "");
    const local =
      process.env.NODE_ENV === "development" &&
      origin.protocol === "http:" &&
      isLocal(origin.hostname);
    return Boolean(
      (process.env.SMTP_HOST || process.env.RESEND_API_KEY) &&
      process.env.AUTH_EMAIL_FROM &&
      (origin.protocol === "https:" || local) &&
      origin.origin === process.env.APP_ORIGIN,
    );
  } catch {
    return false;
  }
}

async function sendSmtp(host: string, { to, subject, text }: Message) {
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = port === 465;
  const user = process.env.SMTP_USER;
  const transport = createTransport({
    host,
    port,
    secure,
    // Never send credentials or links in plain text, except to a local test server.
    requireTLS: !secure && !isLocal(host),
    auth: user ? { user, pass: process.env.SMTP_PASS ?? "" } : undefined,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 10000,
  });
  try {
    await transport.sendMail({
      from: process.env.AUTH_EMAIL_FROM,
      to: { name: "", address: to },
      subject,
      text,
    });
  } finally {
    transport.close();
  }
}

async function sendResend({ to, subject, text }: Message) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + process.env.RESEND_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.AUTH_EMAIL_FROM,
      to: [to],
      subject,
      text,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw Object.assign(Error(), { code: "HTTP_" + res.status });
}

export async function sendMail(message: Message) {
  const host = process.env.SMTP_HOST;
  try {
    await (host ? sendSmtp(host, message) : sendResend(message));
  } catch (e) {
    // Log the code only: provider messages can contain the recipient's address.
    const code = (e as { code?: string } | null)?.code ?? "unknown";
    console.error("Email delivery failed:", code);
    throw Error("Email could not be sent");
  }
}
