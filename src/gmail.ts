import { ImapFlow } from "imapflow";
const env = process.env;
export const gmailReady = () => !!(env.GMAIL_USER && env.GMAIL_APP_PASSWORD);
const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");
export function message(from: string, to: string, subject: string, body: string) {
  if (/[\r\n]/.test(from + to + subject)) throw Error("Invalid header");
  return [
    "From: " + from,
    "To: " + to,
    "Subject: =?UTF-8?B?" + b64(subject) + "?=",
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    b64(body).replace(/.{76}/g, "$&\r\n"),
  ].join("\r\n");
}
// Saves into the mailbox's Drafts folder only; this app never sends email.
export async function saveDraft(to: string, subject: string, body: string) {
  const client = new ImapFlow({
    host: "imap.gmail.com",
    port: 993,
    secure: true,
    auth: { user: env.GMAIL_USER!, pass: env.GMAIL_APP_PASSWORD!.replace(/\s/g, "") },
    logger: false,
  });
  await client.connect();
  try {
    const drafts =
      (await client.list()).find((m) => m.specialUse === "\\Drafts")?.path ??
      "[Gmail]/Drafts";
    await client.append(drafts, message(env.GMAIL_USER!, to, subject, body), ["\\Draft"]);
  } finally {
    await client.logout().catch(() => {});
  }
}
