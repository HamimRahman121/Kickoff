import { sendMail } from "@/shared/api/mail";
export function sendVerification(email: string, link: string) {
  return sendMail({
    to: email,
    subject: "Verify your Kickoff email",
    text:
      "Open this link within 15 minutes to confirm your email and set your password. If you did not request this, ignore this message.\n\n" +
      link,
  });
}
