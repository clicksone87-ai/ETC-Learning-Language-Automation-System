import {
  siWhatsapp,
  siGmail,
  siReddit,
  siBluesky,
  siX,
  siInstagram,
  siFacebook,
  siTelegram,
  siGoogle,
  siMastodon,
  siLemmy,
  siYcombinator,
  siStackexchange,
  siDuckduckgo,
  siEuropeanunion,
  siRss,
} from "simple-icons";
export const brands: Record<string, { path: string; hex: string }> = {
  WhatsApp: siWhatsapp,
  Email: siGmail,
  Gmail: siGmail,
  Reddit: siReddit,
  Bluesky: siBluesky,
  X: siX,
  Instagram: siInstagram,
  Facebook: siFacebook,
  Telegram: siTelegram,
  reddit: siReddit,
  hackernews: siYcombinator,
  stackexchange: siStackexchange,
  // No WordReference brand icon exists, so its feed uses the generic RSS mark.
  wordreference: siRss,
  tenders: siEuropeanunion,
  duckduckgo: siDuckduckgo,
  apifyfb: siFacebook,
  fbsearch: siFacebook,
  fbgroups: siFacebook,
  apifyx: siX,
  apifyxs: siX,
  apifyig: siInstagram,
  apifyrd: siReddit,
  apifyrs: siReddit,
  apifyfg: siFacebook,
  xcommunity: siX,
  bluesky: siBluesky,
  facebook: siFacebook,
  instagram: siInstagram,
  telegram: siTelegram,
  google: siGoogle,
  search: siGoogle,
  x: siX,
  Mastodon: siMastodon,
  mastodon: siMastodon,
  Lemmy: siLemmy,
  lemmy: siLemmy,
};
export type Channel = {
  id: number;
  channel: "WhatsApp" | "Email" | "Social" | "Platform reply";
  platform: string;
  ref: string;
  allowed: boolean;
  needsPermission: boolean;
  link: string | null;
  draft: null | {
    id: number;
    subject: string;
    body: string;
    status: "Pending" | "Approved" | "Rejected" | "Logged" | "Revoked";
    correction: string | null;
    gmail: string | null;
    presence: "Drafts" | "Sent match" | "Missing" | null;
    error: string | null;
  };
};
export type Lead = {
  id: number;
  created: string;
  country: string | null;
  author: string | null;
  contacted_at: string | null;
  removed_at: string | null;
  synthetic: boolean;
  current: boolean;
  reviewable: boolean;
  demand_confirmed_at: string | null;
  published: string | null;
  reply_until?: string | null;
  reasons: string[];
  service: string | null;
  source: string;
  source_name: string;
  language: string;
  need: string | null;
  score: number;
  body: string;
  url: string | null;
  channels: Channel[];
  total: number;
};
export const tabs = [
  ["overview", "Overview"],
  ["leads", "Leads"],
  ["whatsapp", "WhatsApp"],
  ["dm", "Replies & DMs"],
  ["email", "Gmail drafts"],
  ["contacted", "Contacted"],
] as const;
export type Tab = (typeof tabs)[number][0];
export type Dashboard = {
  asOf: string;
  worker: boolean;
  discovery: boolean;
  gmail: boolean;
  autoApprove?: boolean;
  services: { id: string; name: string }[];
  target: number;
  last24: { qualified: number; confirmed: number; contactable: number };
  totals: {
    leads: number;
    open: number;
    today: number;
    confirmed: number;
    whatsapp: number;
    email: number;
    dm: number;
    replies: number;
    socialTotal: number;
    contacted: number;
  };
  byCountry: { country: string; leads: number }[];
  byLanguage: { name: string; leads: number }[];
  byDay: { day: string; leads: number }[];
};
export async function api(path: string, body?: unknown) {
  const r = await fetch("/api/" + path, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", "X-ETC": "1" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  const value = await r.json().catch(() => null);
  if (value === null) throw Error("The dashboard could not load. Please retry.");
  if (!r.ok) throw Error(value.error || "Request failed. Please retry.");
  return value;
}
// Each tab's first page is kept in memory, so switching tabs renders instantly and refreshes quietly.
export const cache = new Map<string, { rows: Lead[]; total: number; page: number }>();
export async function list(tab: string, page = 1, q = "") {
  const rows: Lead[] = await api(
    "list?" + new URLSearchParams({ tab, page: String(page), q }),
  );
  return { rows, total: rows[0]?.total ?? 0 };
}
export function ago(iso: string, now = Date.now()) {
  const s = Math.max(0, (now - Date.parse(iso)) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return Math.floor(s / 60) + "m ago";
  if (s < 86400) return Math.floor(s / 3600) + "h ago";
  if (s < 86400 * 30) return Math.floor(s / 86400) + "d ago";
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}
export const handle = (ref: string) =>
  ref.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
