import { sendMail } from "@/shared/api/mail";
export function sendRecovery(email: string, url: string) {
  return sendMail({
    to: email,
    subject: "Reset your Kickoff password",
    text:
      "Use this link within 15 minutes to change your password. If you did not request this, ignore this email.\n\n" +
      url,
  });
}
