import { z } from "zod";
import { canonical } from "./intent.ts";
import { findPhoneNumbersInText } from "libphonenumber-js";
export const emailAddress = z.email().max(254);
export type Contact = {
  channel: "WhatsApp" | "Email" | "Social";
  ref: string;
  country?: string;
};
const region = new Intl.DisplayNames(["en"], { type: "region" });
const socialHosts =
  /https?:\/\/(?:www\.)?(t\.me|telegram\.me|instagram\.com|ig\.me|m\.me|facebook\.com|fb\.com|x\.com|twitter\.com|bsky\.app|reddit\.com|linkedin\.com)\/[^\s"'<>)\]]{2,120}/gi;
const instagram = /^https:\/\/(?:www\.)?instagram\.com\/([\w.]{1,30})\/?$/i;
const redditUser = /^https:\/\/(?:www\.)?reddit\.com\/(?:user|u)\/([\w-]{3,20})\/?$/i;
const xUser = /^https:\/\/(?:www\.)?(?:x|twitter)\.com\/\w{1,15}\/?$/i;
const telegramUser = /^https:\/\/(?:www\.)?(?:t|telegram)\.me\/\w{1,32}\/?$/i;
const directProfiles: Record<string, RegExp | undefined> = {
  "instagram.com": instagram,
  "ig.me": /^https:\/\/(?:www\.)?ig\.me\/m\/[\w.]{1,30}\/?$/i,
  "reddit.com": redditUser,
  "x.com": xUser,
  "twitter.com": xUser,
  "t.me": telegramUser,
  "telegram.me": telegramUser,
};
export function safeProfile(ref: string) {
  try {
    if (/[\s\\]|\/\.{1,2}(?:\/|$)|%2e/i.test(ref)) return false;
    const u = new URL(ref);
    const direct = directProfiles[u.hostname.replace(/^www\./, "")];
    if (direct && !direct.test(ref)) return false;
    return u.protocol === "https:" && !!canonical(ref) &&
      !u.hash && (!u.search || (u.pathname === "/profile.php" && /^\?id=\d+$/.test(u.search))) &&
      !/\.(localhost|internal|local|lan|home)$/.test(u.hostname) &&
      (platform(ref) !== "Social" || /^\/(?:@|u\/)[\w.-]+\/?$/.test(u.pathname));
  } catch {
    return false;
  }
}
// Only contacts the person wrote into their own public request (or the post's author profile) are used.
export function extract(text: string, authorUrl?: string): Contact[] {
  const out = new Map<string, Contact>();
  for (const m of text.matchAll(/(?:wa\.me\/|whatsapp\.com\/send\?phone=)\+?(\d{7,15})/gi))
    text += " +" + m[1];
  for (const p of findPhoneNumbersInText(text)) {
    const ref = p.number.number;
    out.set(ref, {
      channel: "WhatsApp",
      ref,
      country: p.number.country ? region.of(p.number.country) : undefined,
    });
  }
  // Validate the complete token. A valid suffix of a different address must
  // never become a permission grant for that suffix.
  for (const token of text.split(/[\s,;:()<>\[\]"]+/u)) {
    if (!token.includes("@")) continue;
    const ref = token.toLowerCase().replace(/[.!?]$/, "");
    if (emailAddress.safeParse(ref).success && !/@(example|test|domain|email)\./.test(ref))
      out.set(ref, { channel: "Email", ref });
  }
  for (const m of [...text.matchAll(socialHosts)].map((m) => m[0]).concat(authorUrl ?? [])) {
    const ref = m.replace(/[.,!?]+$/, "");
    if (safeProfile(ref) && !/wa\.me|\/(posts|status|comments|watch|search)\b/.test(ref))
      out.set(ref, { channel: "Social", ref });
  }
  return [...out.values()].slice(0, 6);
}
export function platform(ref: string) {
  const h = ref.replace(/^https?:\/\/(www\.)?/, "").split("/")[0];
  return (
    {
      "t.me": "Telegram",
      "telegram.me": "Telegram",
      "instagram.com": "Instagram",
      "ig.me": "Instagram",
      "m.me": "Facebook",
      "facebook.com": "Facebook",
      "fb.com": "Facebook",
      "x.com": "X",
      "twitter.com": "X",
      "bsky.app": "Bluesky",
      "reddit.com": "Reddit",
      "linkedin.com": "LinkedIn",
      "news.ycombinator.com": "Hacker News",
      "ell.stackexchange.com": "Stack Exchange",
    } as Record<string, string>
  )[h] ?? (/\/@[\w.]+$/.test(ref) ? "Mastodon" : /\/u\/[\w.]+$/.test(ref) ? "Lemmy" : "Social");
}
// Direct-message link; Reddit is the only platform that accepts a pre-filled message in the URL.
export function dmLink(ref: string, body: string) {
  const reddit = ref.match(redditUser);
  if (reddit)
    return (
      "https://www.reddit.com/message/compose/?to=" +
      reddit[1] +
      "&subject=" +
      encodeURIComponent("English practice") +
      "&message=" +
      encodeURIComponent(body)
    );
  const ig = ref.match(instagram);
  if (ig) return "https://ig.me/m/" + ig[1];
  return ref;
}
export const whatsappLink = (phone: string, body: string) =>
  "https://wa.me/" + phone.replace(/\D/g, "") + "?text=" + encodeURIComponent(body);
export const gmailLink = (to: string, subject: string, body: string) =>
  "https://mail.google.com/mail/?view=cm&fs=1&to=" +
  encodeURIComponent(to) +
  "&su=" +
  encodeURIComponent(subject) +
  "&body=" +
  encodeURIComponent(body);
