import { z } from "zod";
import { canonical, learnerEvidence, requestText, mentionsChildLearner, isGuardianRequest, refusesContact, selfIdentifiedMinor } from "./intent.ts";

import { webEngines } from "./freshness.ts";
import { findPhoneNumbersInText, getCountries } from "libphonenumber-js";

// Search engines may return the same resource as a more restrictive connector.
export function restrictedSource(url?: string | null) {
  if (!url) return;
  try {
    const host = new URL(url).hostname.replace(/\.$/, "");
    if (/(^|\.)wordreference\.com$/.test(host)) return "wordreference";
    if (/(^|\.)ted\.europa\.eu$/.test(host)) return "tenders";
    if (/(^|\.)ell\.stackexchange\.com$/.test(host)) return "stackexchange";
  } catch { /* Invalid links are checked again before opening. */ }
}

export function reviewDestination(r: {source: string; body: string; need?: string | null; url?: string | null}) {
  const only = restrictedSource(r.url);
  if (webEngines.includes(r.source)) {
    const post = requestText(r.body);
    // Direct details split off by a missing section, a comment or a regional
    // contact list cannot be tied to the requester. Keep the lead for review.
    const parts = post.split(/(?:\.{3,}|…)/);
    if (post.length < r.body.length && extract(r.body.slice(post.length)).length) return false;
    if (parts.length > 1 && parts.some(part => extract(part).length && !learnerEvidence(part, r.source))) return false;
    const direct = extract(post).filter(c => c.channel !== "Social");
    if (direct.length !== new Set(direct.map(c => c.channel)).size) return false;
  }
  return r.source !== "wordreference" && (!only || only === r.source) &&
    !refusesContact(r.body) && !selfIdentifiedMinor(r.body) &&
    ((r.need !== "Child lessons" && !mentionsChildLearner(r.body)) || isGuardianRequest(r.body));
}
export const emailAddress = z.email().max(254);
export type Contact = {
  channel: "WhatsApp" | "Email" | "Social";
  ref: string;
  country?: string;
};
const region = new Intl.DisplayNames(["en"], { type: "region" });

const countryNames = new Map<string,string>();
const countryLanguages = ["es", "pt", "fr", "de", "it", "ru", "uk", "ar", "id", "vi"].map(l => new Intl.DisplayNames([l], {type:"region"}));
for (const code of getCountries()) {
  const name = region.of(code);
  if (name) {
    countryNames.set(name.toLowerCase(), name);
    for (const names of countryLanguages) {
      const label = names.of(code);
      if (label && label !== code) countryNames.set(label.toLowerCase(), name);
    }
  }
}
// Location comes only from first-person statements, never from search locale, group or profile.
export function declaredCountry(text: string) {
  const locations = new Set<string>();
  for (const match of text.matchAll(/(?:^|[.!?,\s])(?:i (?:live|reside) in|i(?: am|['’]m) (?:currently )?(?:living|based) in|vivo (?:en|em)|moro (?:em|no|na)|j['’]habite (?:en|au|aux)|ich (?:lebe|wohne) in|vivo in|я живу в|я мешкаю в|أعيش في|اسكن في|saya tinggal di|tôi sống ở)\s+([\p{L}\p{M}’' -]{2,55})/giu)) {
    const words = match[1].toLowerCase().trim().split(/\s+/);
    for (let n = Math.min(6, words.length); n; n--) {
      const location = countryNames.get(words.slice(0,n).join(" "));
      if (location && (n === words.length || /^(?:and|but|for|now|y|e|et|und|и|و|dan|và)$/.test(words[n]))) { locations.add(location); break; }
    }
  }
  if (locations.size === 1) return locations.values().next().value;
}
const socialHosts =
  /https?:\/\/(?:www\.)?(t\.me|telegram\.me|instagram\.com|ig\.me|m\.me|facebook\.com|fb\.com|x\.com|twitter\.com|bsky\.app|reddit\.com|linkedin\.com)\/[^\s"'<>)\]]{2,120}/gi;
const instagram = /^https:\/\/(?:www\.)?instagram\.com\/([\w.]{1,30})\/?$/i;
const redditUser = /^https:\/\/(?:www\.)?reddit\.com\/(?:user|u)\/([\w-]{3,20})\/?$/i;
const xUser = /^https:\/\/(?:www\.)?(?:x|twitter)\.com\/\w{1,15}\/?$/i;
const telegramUser = /^https:\/\/(?:www\.)?(?:t|telegram)\.me\/\w{1,32}\/?$/i;
const directProfiles: Record<string, RegExp | undefined> = {
  "facebook.com": /^https:\/\/(?:www\.)?facebook\.com\/(?!(?:groups|watch|messages|marketplace|help|share|login|reel|story|posts|photo)(?:\/|$))(?:[a-z0-9.]+\/?|profile\.php\?id=\d+)$/i,
  "fb.com": /^https:\/\/(?:www\.)?fb\.com\/[a-z0-9.]+\/?$/i,
  "m.me": /^https:\/\/m\.me\/[\w.]+\/?$/i,
  "linkedin.com": /^https:\/\/(?:www\.)?linkedin\.com\/in\/[\w-]+\/?$/i,
  "bsky.app": /^https:\/\/bsky\.app\/profile\/[\w.:-]+\/?$/i,
  "news.ycombinator.com": /^https:\/\/news\.ycombinator\.com\/user\?id=[\w-]+$/i,
  "ell.stackexchange.com": /^https:\/\/ell\.stackexchange\.com\/users\/\d+(?:\/[-\w]+)?\/?$/i,
  "instagram.com": instagram,
  "ig.me": /^https:\/\/(?:www\.)?ig\.me\/m\/[\w.]{1,30}\/?$/i,
  "reddit.com": redditUser,
  "x.com": xUser,
  "twitter.com": xUser,
  "t.me": telegramUser,
  "telegram.me": telegramUser,
};
// Only a stored public request can be a manual reply target. Never follow search redirects.
export function requestLink(ref?: string | null): string | null {
  if (!ref || ref.length > 1800 || /[\s\\]|%2e|\/\.{1,2}(?:\/|$)/i.test(ref)) return null;
  try {
    const u = new URL(ref);
    const path = decodeURIComponent(u.pathname);
    const host = u.hostname.replace(/\.$/, "");
    if (u.protocol !== "https:" || canonical(ref) !== ref || u.pathname === "/" || safeProfile(ref) ||
        /(^|\.)(wa\.me|whatsapp\.com|m\.me|ig\.me|messenger\.com|mail\.google\.com|t\.me|telegram\.me|bit\.ly|t\.co)$/i.test(host) ||
        /\/(?:messages?|messaging|direct|compose|send|chat|intent|profile\.php|redirect|goto|search|out|url)(\/|$)/i.test(path) ||
        /(^|\.)facebook\.com$/.test(host) && !/\/(?:posts|permalink|videos|reel)\/|^\/(?:story|permalink|photo)\.php$/i.test(path) ||
        /(^|\.)(x\.com|twitter\.com)$/.test(host) && !/\/status\/\d+/i.test(path) ||
        /(^|\.)instagram\.com$/.test(host) && !/^\/(?:p|reel|tv)\/[\w-]+$/i.test(path) ||
        /(^|\.)reddit\.com$/.test(host) && !/\/comments\//i.test(path) ||
        host === "bsky.app" && !/^\/profile\/[^/]+\/post\/[\w-]+$/i.test(path) ||
        /\.(localhost|internal|local|lan|home|onion)\.?$/i.test(u.hostname) ||
        /(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|search\.yahoo\.com)\.?$/i.test(u.hostname)) return null;
    return ref;
  } catch { return null; }
}
export function safeProfile(ref: string) {
  try {
    if (/[\s\\]|\/\.{1,2}(?:\/|$)|%2e/i.test(ref)) return false;
    const u = new URL(ref);
    const direct = directProfiles[u.hostname.replace(/^www\./, "")];
    if (direct && !direct.test(ref)) return false;
    return u.protocol === "https:" && !!canonical(ref) &&
      !u.hash && (!u.search || (u.hostname === "news.ycombinator.com" && !!direct) || (u.pathname === "/profile.php" && /^\?id=\d+$/.test(u.search))) &&
      !/\.(localhost|internal|local|lan|home)$/.test(u.hostname) &&
      (platform(ref) !== "Social" || /^\/(?:@|u\/)[\w.-]+\/?$/.test(u.pathname));
  } catch {
    return false;
  }
}
// Only contacts the person posted, or the post author's profile, are used.
export function extract(text: string, authorUrl?: string): Contact[] {
  const out = new Map<string, Contact>();
  for (const m of text.matchAll(/(?:^|[\s(<])(?:https?:\/\/)?(?:wa\.me\/|(?:api\.)?whatsapp\.com\/send\?phone=)\+?(\d{7,15})(?=$|[\s)>,.!?&])/gi))
    text += " +" + m[1];
  for (const p of findPhoneNumbersInText(text)) {
    const ref = p.number.number;
    out.set(ref, {
      channel: "WhatsApp",
      ref,
      country: p.number.country ? region.of(p.number.country) : undefined,
    });
  }
  // Validate the whole token so a valid suffix of another address never grants permission.
  for (const token of text.split(/[\s,;:()<>\[\]"،؛，：。！？、۔]+/u)) {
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
