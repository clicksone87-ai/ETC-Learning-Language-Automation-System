import { createHash } from "node:crypto";
import { ImapFlow } from "imapflow";
import { emailAddress as address } from "./contacts.ts";
const env = process.env;
export const gmailReady = () =>
  address.safeParse(env.GMAIL_USER).success && !!env.GMAIL_APP_PASSWORD?.trim() &&
  !/^[A-Z][A-Z_0-9]*=/.test(env.GMAIL_APP_PASSWORD.trim());
const b64 = (s: string) => Buffer.from(s, "utf8").toString("base64");
// Each RFC 2047 encoded word must fit in 75 characters. Split at code points.
function encodedSubject(subject: string) {
  const words = [""];
  for (const char of subject) {
    if (Buffer.byteLength(words[words.length - 1] + char) > 42) words.push("");
    words[words.length - 1] += char;
  }
  return words.map((s) => "=?UTF-8?B?" + b64(s) + "?=").join("\r\n ");
}
export function message(
  from: string,
  to: string,
  subject: string,
  body: string,
) {
  // An empty recipient saves a draft the owner copies into the post, profile or chat it links to.
  if (
    !address.safeParse(from).success ||
    (to !== "" && !address.safeParse(to).success) ||
    /[\x00-\x1f\x7f]/.test(subject)
  )
    throw Error("Invalid header");
  return [
    "From: " + from,
    ...(to ? ["To: " + to] : []),
    "Subject: " + encodedSubject(subject),
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    b64(body).replace(/.{76}/g, "$&\r\n"),
  ].join("\r\n");
}
function gmailClient() {
  const client = new ImapFlow({
    host: "imap.gmail.com",
    port: 993,
    secure: true,
    auth: {
      user: env.GMAIL_USER!,
      pass: env.GMAIL_APP_PASSWORD!.replace(/\s/g, ""),
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    logger: false,
  });
  // A socket error must fail this job without terminating the worker.
  client.on("error", () => client.close());
  return client;
}
type DraftMailbox = {
  connect(): Promise<unknown>;
  list(): Promise<{ path: string; specialUse?: string }[]>;
  mailboxOpen(path: string): Promise<unknown>;
  search(
    query: { header: { "Message-ID": string } },
    options: { uid: true },
  ): Promise<number[] | false | undefined>;
  append(path: string, raw: string, flags: string[]): Promise<unknown>;
  logout(): Promise<unknown>;
};
type DraftCleaner = DraftMailbox & { messageDelete(range: number[], options: { uid: true }): Promise<boolean> };
export const draftKey = (to: string, draftId: number) =>
  "<etc-" + createHash("sha256").update(JSON.stringify([env.GMAIL_USER!, to, draftId])).digest("hex").slice(0, 32) + "@etc.invalid>";
async function openDrafts(client: DraftMailbox) {
  await client.connect();
  const path = (await client.list()).find((m) => m.specialUse === "\\Drafts")?.path ?? "[Gmail]/Drafts";
  await client.mailboxOpen(path);
  return path;
}
// If APPEND succeeded but the reply or commit was lost, a retry can find the copy in Drafts.
export async function saveDraft(
  to: string,
  subject: string,
  body: string,
  draftId: number,
  createClient: () => DraftMailbox = gmailClient,
) {
  if (!gmailReady() || !Number.isSafeInteger(draftId) || draftId < 1)
    throw Error("Gmail draft unavailable");
  const messageId = draftKey(to, draftId);
  const raw =
    "Message-ID: " + messageId + "\r\n" + message(env.GMAIL_USER!, to, subject, body);
  const client = createClient();
  try {
    const drafts = await openDrafts(client);
    const matches = await client.search(
      { header: { "Message-ID": messageId } },
      { uid: true },
    );
    if (!Array.isArray(matches)) throw Error("Draft lookup failed");
    if (!matches.length && client instanceof ImapFlow && await sentMatch(client, { to, subject, key: messageId })) return "Sent match";
    if (!matches.length && client instanceof ImapFlow) await client.mailboxOpen(drafts);
    if (!matches.length && !(await client.append(drafts, raw, ["\\Draft"])))
      throw Error("Draft append failed");
    return "Drafts" as const;
  } catch {
    // Do not persist provider diagnostics, login details or message contents.
    throw Error("Gmail could not verify or save this draft");
  } finally {
    await client.logout().catch(() => {});
  }
}
// A withdrawn draft leaves Gmail Drafts. Only the copy this system saved is found, by its own Message-ID.
export async function removeDraft(to: string, draftId: number, createClient: () => DraftCleaner = gmailClient, savedKey?: string) {
  if (!gmailReady() || !Number.isSafeInteger(draftId) || draftId < 1) throw Error("Gmail draft unavailable");
  const client = createClient();
  try {
    await openDrafts(client);
    const matches = await client.search({ header: { "Message-ID": savedKey ?? draftKey(to, draftId) } }, { uid: true });
    if (!Array.isArray(matches)) throw Error("Draft lookup failed");
    if (matches.length && !(await client.messageDelete(matches, { uid: true }))) throw Error("Draft delete failed");
  } catch {
    throw Error("Gmail could not remove this draft");
  } finally {
    await client.logout().catch(() => {});
  }
}

type EmailLookup = { to: string; subject: string; key: string; since?: Date };

// Gmail can replace Message-ID on Send. An envelope match is only a duplicate warning,
// never evidence for a manual "Contacted" decision.
async function sentMatch(client: ImapFlow, item: EmailLookup) {
  const sent = (await client.list()).find(m => m.specialUse === "\\Sent");
  if (!sent) throw Error("Sent mailbox unavailable");
  await client.mailboxOpen(sent.path, { readOnly: true });
  const exact = await client.search({ header: { "Message-ID": item.key } }, { uid: true });
  if (!Array.isArray(exact)) throw Error("Sent lookup failed");
  if (exact.length) return true;
  const since = item.since ?? new Date(Date.now() - 14 * 86_400_000);
  const ids = await client.search({ to: item.to, since }, { uid: true });
  if (!Array.isArray(ids)) throw Error("Recipient lookup failed");
  if (!ids.length) return false;
  for await (const msg of client.fetch(ids, { envelope: true, internalDate: true }, { uid: true })) {
    if (msg.internalDate && +new Date(msg.internalDate) >= +since &&
        msg.envelope?.subject === item.subject &&
        msg.envelope.to?.some(r => r.address?.toLowerCase() === item.to.toLowerCase())) return true;
  }
  return false;
}

export async function mailboxPresence(item: EmailLookup) {
  const client = gmailClient();
  try {
    await client.connect();
    const path = (await client.list()).find(m => m.specialUse === "\\Drafts")?.path;
    if (!path) throw Error("Drafts mailbox unavailable");
    await client.mailboxOpen(path, { readOnly: true });
    const matches = await client.search({ header: { "Message-ID": item.key } }, { uid: true });
    if (!Array.isArray(matches)) throw Error("Draft lookup failed");
    if (matches.length) return "Drafts";
    return await sentMatch(client, item) ? "Sent match" : "Missing";
  } finally {
    await client.logout().catch(() => {});
  }
}
