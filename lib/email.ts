import { env } from "@/lib/env";

export async function sendVerificationEmail(
  to: string,
  verifyUrl: string,
): Promise<void> {
  const from = env().EMAIL_FROM ?? "Campus Connect <noreply@example.edu>";
  const key = env().RESEND_API_KEY;
  if (!key) {
    console.info("[email:dev] verification link for %s: %s", to, verifyUrl);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: "Verify your campus account",
      html: `<p>Verify your email:</p><p><a href="${verifyUrl}">${verifyUrl}</a></p>`,
    }),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Resend failed: ${res.status} ${t}`);
  }
}
