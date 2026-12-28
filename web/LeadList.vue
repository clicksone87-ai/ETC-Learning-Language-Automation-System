<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from "vue";
import {
  Search,
  X,
  ExternalLink,
  Copy,
  Trash2,
  Check,
  Send,
  MapPin,
  Languages,
  Target,
  Inbox,
  RotateCcw,
} from "@lucide/vue";
import { api, ago, handle, cache, list, tabs, type Lead, type Channel } from "./lib";
import Brand from "./Brand.vue";
const props = defineProps<{
  tab: string;
  version: number;
  gmail: boolean;
  autoApprove: boolean;
  services: { id: string; name: string }[];
  offline: boolean;
}>();
const emit = defineEmits<{ changed: [] }>();
const rows = ref<Lead[]>(cache.get(props.tab)?.rows ?? []),
  total = ref(cache.get(props.tab)?.total ?? 0),
  page = ref(1),
  q = ref(""),
  loading = ref(true),
  error = ref(""),
  actionError = ref(""),
  open = ref<Lead | null>(null),
  confirmDelete = ref(false),
  confirmReject = ref(false),
  selectedService = ref(""),
  edits = ref<Record<number, string>>({}),
  evidence = ref<Record<string, string>>({}),
  busy = ref(false),
  copied = ref(0),
  close = ref<HTMLButtonElement>();
const title = computed(() => tabs.find((t) => t[0] === props.tab)?.[1] ?? "Leads");
const focus = computed<Channel["channel"] | null>(() =>
  props.tab === "whatsapp" ? "WhatsApp" : props.tab === "email" ? "Email" : props.tab === "dm" ? "Social" : null,
);
const channelHint = ref("");
const newChannel = ref<Channel["channel"] | "">("");
const newContact = ref("");
const newEvidence = ref("");
const choices = computed(() => (["Email", "WhatsApp", "Social", "Platform reply"] as const)
  .filter(type => (type !== "Platform reply" || open.value?.url) &&
    !open.value?.channels.some(c => c.channel === type)));
function clearContact() {
  newChannel.value = "";
  newContact.value = "";
  newEvidence.value = "";
}
watch(newChannel, () => { newContact.value = ""; newEvidence.value = ""; });
const matchesTab = (c: Channel, type: Channel["channel"]) =>
  c.channel === type || (type === "Social" && c.channel === "Platform reply");
const emptyHint = computed(() => {
  if (q.value.trim()) return "No leads match your search.";
  if (props.tab === "contacted") return "Leads you mark as contacted appear here.";
  if (!focus.value) return "No current leads in this list.";
  return channelHint.value || "No open leads have permission for this channel.";
});
let request = 0;
// One page can show a permission issue, but only a complete page can prove absence.
async function explainEmpty(id: number, channel: Channel["channel"]) {
  const page = await list("leads").catch(() => null);
  if (!page || id !== request) return;
  const contacts = page.rows.flatMap(l => l.channels.filter(c => matchesTab(c, channel)));
  if (!page.total) channelHint.value = "There are no open leads to contact.";
  else if (contacts.some(c => c.needsPermission && c.ref)) {
    channelHint.value = "Permission is missing. Open the lead and record how the learner agreed to contact on this channel.";
  } else if (!contacts.length && page.rows.length === page.total) {
    channelHint.value = {
      Email: "No open lead has an email address on file. Gmail drafts need an address and permission to email.",
      WhatsApp: "No open lead has a WhatsApp number on file. A draft needs a number and permission to message.",
      Social: "No social profile or approved reply is available. Review the original request in Leads.",
      "Platform reply": "No approved replies are available.",
    }[channel];
  }
}
async function load(next = 1) {
  const id = ++request;
  loading.value = true;
  try {
    // Refresh the visible pages together. New records can shift page boundaries.
    const first = await list(props.tab, 1, q.value);
    if (id !== request) return;
    const pages = Math.min(next, Math.ceil(first.total / 50) || 1);
    const rest = await Promise.all(
      Array.from({ length: pages - 1 }, (_, i) => list(props.tab, i + 2, q.value)),
    );
    if (id !== request) return;
    const leads = new Map([first, ...rest].flatMap((p) => p.rows.map((l) => [l.id, l] as const)));
    rows.value = Array.from(leads.values());
    total.value = first.total;
    channelHint.value = "";
    if (!first.total && focus.value && !q.value.trim()) void explainEmpty(id, focus.value);
    page.value = pages;
    if (open.value) {
      const refreshed = leads.get(open.value.id);
      if (refreshed) open.value = refreshed;
      else hide();
    }
    if (!q.value) cache.set(props.tab, { ...first, page: 1 });
    error.value = "";
  } catch (e) {
    if (id !== request) return;
    error.value = (e as Error).message;
    cache.delete(props.tab);
    rows.value = [];
    total.value = 0;
    if (open.value) hide();
  } finally {
    if (id === request) loading.value = false;
  }
}
let typing = 0;
watch(q, () => {
  request++;
  page.value = 1;
  loading.value = true;
  clearTimeout(typing);
  typing = window.setTimeout(() => load(), 220);
});
watch(() => props.version, () => load(page.value));
onMounted(() => load());
onUnmounted(() => {
  clearTimeout(typing);
  request++;
});
let opener: HTMLElement | null = null;
function show(l: Lead, event: MouseEvent) {
  if (loading.value) return;
  opener = event.currentTarget as HTMLElement;
  open.value = l;
  clearContact();
  confirmDelete.value = false;
  confirmReject.value = false;
  selectedService.value = "";
  edits.value = {};
  evidence.value = {};
  actionError.value = "";
  void nextTick(() => close.value?.focus());
}
function hide() {
  evidence.value = {};
  open.value = null;
  clearContact();
  void nextTick(() => {
    if (opener?.isConnected) opener.focus();
    else document.getElementById("main")?.focus();
  });
}
function trap(event: KeyboardEvent) {
  const dialog = event.currentTarget as HTMLElement;
  const controls = dialog.querySelectorAll<HTMLElement>("button:enabled, a[href], input:enabled, textarea:enabled, select:enabled");
  const first = controls[0], last = controls[controls.length - 1];
  if (document.activeElement === (event.shiftKey ? first : last)) {
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  }
}
const canReview = computed(() => !!open.value?.current && !open.value.removed_at && !props.offline && !busy.value);
const external = computed(() => canReview.value && !loading.value && !open.value?.synthetic && !open.value?.contacted_at);
const canLog = computed(() => canReview.value && (open.value?.synthetic || open.value?.contacted_at ||
  open.value?.channels.some((c) => c.allowed && c.draft?.status === "Approved")));
const approved = (c: Channel) => external.value && c.allowed && c.draft?.status === "Approved";
const dateOf = (l: Lead) => l.contacted_at || l.published || l.created;
const dateLabel = (l: Lead) => l.contacted_at ? "Contacted" : l.published ? "Published" : "Found";
const label = (c: Channel) =>
  c.channel === "Platform reply" ? "Reply on original post" : c.channel === "Social" ? handle(c.ref) : c.ref;
const brand = (c: Channel) => (c.channel === "Email" ? "Gmail" : c.platform);
async function act(action: string, extra: object, leave = true) {
  if (busy.value || props.offline) return;
  const id = open.value?.id;
  busy.value = true;
  actionError.value = "";
  try {
    await api("action", { action, ...extra });
    if (action === "addContact" && open.value?.id === id) clearContact();
    if (leave && open.value?.id === id) hide();
    emit("changed");
  } catch (e) {
    actionError.value = (e as Error).message;
    emit("changed");
  } finally {
    busy.value = false;
  }
}
function decide(c: Channel, decision: "Approved" | "Rejected") {
  if (!canReview.value || !c.allowed || c.draft?.status !== "Pending") return;
  const draft = c.draft.id;
  const body = decision === "Approved" ? edits.value[draft] ?? c.draft.body : c.draft.body;
  void act("decision", { draft, decision, body }, false);
}
function edit(c: Channel, event: Event) {
  if (c.draft?.status === "Pending") edits.value[c.draft.id] = (event.target as HTMLTextAreaElement).value;
}
// A refreshed channel can retain its ID when its address changes.
const evidenceKey = (c: Channel) => c.id + ":" + c.ref;
function canGrant(c: Channel) {
  const size = evidence.value[evidenceKey(c)]?.trim().length ?? 0;
  return canReview.value && !loading.value && !open.value?.contacted_at &&
    !c.allowed && c.needsPermission && !!c.ref && size >= 4 && size <= 900;
}
function grant(c: Channel) {
  if (!open.value || !canGrant(c)) return;
  void act("permission", {
    lead: open.value.id,
    type: c.channel,
    contact: c.ref,
    expectedChannel: c.id,
    evidence: evidence.value[evidenceKey(c)].trim(),
  }, false);
}
const destination = computed(() => newChannel.value === "Platform reply" ? open.value?.url : newContact.value.trim());
watch(destination, () => { newEvidence.value = ""; });
const canAdd = computed(() => canReview.value && !loading.value && open.value?.reviewable &&
  newChannel.value && choices.value.includes(newChannel.value) && destination.value &&
  newEvidence.value.trim().length >= 4);
function addContact() {
  if (!canAdd.value || !open.value) return;
  void act("addContact", {lead: open.value.id, type: newChannel.value,
    contact: destination.value, evidence: newEvidence.value.trim()}, false);
}
const setContacted = (on: boolean) => {
  if (!open.value || !!open.value.contacted_at === on) return;
  void act("contacted", { id: open.value.id, on }, props.tab !== "contacted" || !on);
};
async function copy(c: Channel) {
  if (!approved(c) || !c.draft) return;
  try {
    await navigator.clipboard.writeText(c.draft.correction ?? c.draft.body);
    copied.value = c.id;
    setTimeout(() => (copied.value = 0), 1600);
  } catch {
    actionError.value = "Clipboard unavailable. Select the approved message to copy it.";
  }
}
const draftState = (c: Channel, lead: Lead) =>
  !lead.service ? "Review service" : !c.draft ? "Waiting for draft" :
  c.draft.status === "Pending" ? "Awaiting review" : ({
    "In Gmail": c.draft.presence === "Sent match" ? "Matching email in Sent" :
      c.draft.presence === "Missing" ? "Draft no longer found" :
      c.draft.presence === "Drafts" ? "In Gmail Drafts" : "Saved to Gmail",
    Queued: "Saving to Gmail…",
    Failed: "Gmail save failed",
    Sent: "Sent",
    "Not connected": "Saved locally",
  })[c.channel === "Email" ? c.draft.gmail ?? "" : ""] ?? c.draft.status;
</script>
<template>
  <section class="list fade">
    <div class="head">
      <div>
        <p class="eyebrow">{{ total }} {{ total === 1 ? "lead" : "leads" }}</p>
        <h1>{{ title }}</h1>
      </div>
      <label class="search">
        <Search />
        <input v-model="q" type="search" maxlength="120" placeholder="Search topics, languages, countries or posts" aria-label="Search leads" />
      </label>
    </div>
    <div v-if="tab === 'email'" class="note">
      <Brand name="Gmail" :size="20" />
      <p v-if="gmail && autoApprove">This list shows permitted email contacts. Only unsent drafts appear in Gmail Drafts. Check each status before sending manually.</p>
      <p v-else-if="gmail">Gmail is configured. Review each draft here. After approval, check its save status before opening Gmail. Nothing is sent automatically.</p>
      <p v-else>Gmail is not connected. Review local drafts here and open approved messages in Gmail manually.</p>
    </div>
    <div v-if="error" role="alert" class="alert">{{ error }} <button class="ghost" @click="load()">Retry</button></div>
    <ul class="rows" v-if="rows.length">
      <li v-for="(l, i) in rows" :key="l.id" :style="{ '--i': Math.min(i, 12) }">
        <button class="row" :aria-disabled="loading" @click="show(l, $event)">
          <span class="src"><Brand :name="l.source" :size="20" :label="l.source_name" /></span>
          <span class="main">
            <span class="meta">
              <b>{{ l.author || "Someone on " + l.source_name }}</b>
              <span v-if="l.language" class="chip"><Languages />{{ l.language }}</span>
              <span v-if="l.country" class="chip"><MapPin />{{ l.country }}</span>
              <span v-if="l.need" class="chip">{{ l.need }}</span>
              <span v-if="l.synthetic" class="chip demo">SYNTHETIC</span>
              <span v-if="l.removed_at" class="chip gone">Removed</span>
              <time :datetime="dateOf(l)" :title="new Date(dateOf(l)).toLocaleString()">{{ dateLabel(l) }} {{ ago(dateOf(l)) }}</time>
            </span>
            <span class="text" dir="auto">{{ l.body }}</span>
            <span class="contacts" v-if="l.channels.length && l.current && !l.removed_at">
              <template
                v-for="c in l.channels.filter((c) => c.allowed && (!focus || matchesTab(c, focus)))"
                :key="c.id"
              >
                <span class="contact" :class="c.channel">
                  <Brand :name="brand(c)" :size="15" />{{ label(c) }}
                </span>
                <em v-if="focus" class="state" :data-state="c.draft?.gmail">{{ draftState(c, l) }}</em>
              </template>
            </span>
          </span>
        </button>
      </li>
    </ul>
    <div v-else-if="loading" class="rows">
      <div v-for="n in 6" :key="n" class="skeleton line"></div>
    </div>
    <div v-else-if="!error" class="empty">
      <Inbox />
      <p role="status">{{ emptyHint }}</p>
      <a v-if="focus && !q.trim()" class="link" href="#leads">Review open leads</a>
    </div>
    <button v-if="rows.length < total" class="ghost more" :disabled="loading" @click="load(page + 1)">
      {{ loading ? "Loading…" : "Show more" }}
    </button>
  </section>
  <Transition name="shade"><div v-if="open" class="shade" @click="hide"></div></Transition>
  <Transition name="drawer">
    <aside v-if="open" class="drawer" role="dialog" aria-modal="true" :aria-label="'Lead from ' + open.source_name" @keydown.esc="hide" @keydown.tab="trap">
      <div class="drawer-head">
        <span class="src"><Brand :name="open.source" :size="22" /></span>
        <div>
          <b>{{ open.author || "Someone on " + open.source_name }}</b>
          <small>{{ open.source_name }} · Found {{ ago(open.created) }}</small>
        </div>
        <button ref="close" class="icon" aria-label="Close" @click="hide"><X /></button>
      </div>
      <div class="drawer-body">
        <p v-if="open.synthetic" class="chip demo">SYNTHETIC · Local test only</p>
        <p v-if="open.removed_at" class="chip gone">Removed · Contact history only</p>
        <p v-else-if="!open.current" class="muted">This lead is no longer eligible for contact.</p>
        <p v-else-if="offline" role="status" class="muted">Reconnecting. Actions are paused.</p>
        <blockquote dir="auto">{{ open.body }}</blockquote>
        <p v-if="open.source === 'tenders' && open.reply_until" class="muted">Submission deadline <time :datetime="open.reply_until">{{ new Date(open.reply_until).toLocaleString() }}</time>. Check the notice for the permitted submission channel.</p>
        <p v-if="open.need === 'Child lessons'" class="muted">Only contact an adult parent or guardian. Verify that the contact belongs to them and record their permission before preparing a reply.</p>
        <p v-if="open.source === 'stackexchange'" class="muted">This is a public English question. A profile alone does not authorize private outreach.</p>
        <p class="muted" v-if="open.published">Published <time :datetime="open.published">{{ new Date(open.published).toLocaleString() }}</time></p>
        <p class="muted" v-else>Publication date unavailable</p>
        <a v-if="external && open.url && /^https?:\/\//.test(open.url) && open.reviewable"
          class="link" :href="open.url" target="_blank" rel="noopener noreferrer">Open original post <ExternalLink /></a>
        <dl class="facts">
          <div><dt><MapPin /> Country</dt><dd>{{ open.country || "Unknown" }}</dd></div>
          <div><dt><Languages /> Language</dt><dd>{{ open.language }}</dd></div>
          <div><dt><Target /> Need</dt><dd>{{ open.need || "General English" }}</dd></div>
        </dl>
        <div>
          <h2>Qualification · {{ open.score }}/100</h2>
          <p class="muted">{{ open.reasons.join(" · ") }}</p>
          <p v-if="open.service">{{ services.find(s => s.id === open?.service)?.name ?? open.service }}</p>
        </div>
        <div v-if="open.current && !open.removed_at && !open.contacted_at" class="review">
          <p v-if="open.demand_confirmed_at" role="status">Request confirmed by reviewer</p>
          <button v-else class="ghost" :disabled="!canReview"
            @click="act('confirmDemand', { id: open.id }, false)">Confirm learner request</button>
          <template v-if="!open.service">
            <label for="service">Review the request before assigning a service</label>
            <select id="service" v-model="selectedService">
              <option value="">Choose a verified service</option>
              <option v-for="service in services" :key="service.id" :value="service.id">{{ service.name }}</option>
            </select>
            <button class="btn" :disabled="!canReview || !selectedService"
              @click="act('review', { lead: open.id, qualified: true, service: selectedService }, false)">Assign service</button>
          </template>
          <button v-if="!confirmReject" class="ghost" :disabled="!canReview" @click="confirmReject = true">Flag as false positive</button>
          <div v-else class="confirm">
            Remove from qualified leads?
            <button class="ghost danger" :disabled="!canReview" @click="act('review', { lead: open.id, qualified: false, service: null })">Reject lead</button>
            <button class="ghost" @click="confirmReject = false">Cancel</button>
          </div>
        </div>
        <h2>Contact</h2>
        <p v-if="!open.channels.length" class="muted">No permitted contact is available for this request.</p>
        <form v-if="open.reviewable && choices.length" class="review contact-review" autocomplete="off" @submit.prevent="addContact">
          <label for="add-channel">Add a verified contact or reply</label>
          <select id="add-channel" v-model="newChannel" :disabled="!canReview || loading">
            <option value="">Choose a channel</option>
            <option v-for="type in choices" :key="type" :value="type">{{ type === "Platform reply" ? "Reply on original post" : type === "Social" ? "Social profile" : type }}</option>
          </select>
          <template v-if="newChannel && choices.includes(newChannel)">
            <p v-if="newChannel === 'Platform reply'" class="muted">Only reply on the original post if the learner invites a response and the platform allows it. You will review and copy the message yourself.</p>
            <template v-else>
              <label for="new-contact">{{ newChannel === "Email" ? "Learner’s email" : newChannel === "WhatsApp" ? "WhatsApp number with country code" : "Public profile URL" }}</label>
              <input id="new-contact" v-model="newContact" :type="newChannel === 'Email' ? 'email' : newChannel === 'WhatsApp' ? 'tel' : 'url'"
                required maxlength="180" :disabled="!canReview" spellcheck="false" />
            </template>
            <label for="new-evidence">How did the learner invite this {{ newChannel === "Platform reply" ? "reply" : "contact" }}?</label>
            <textarea id="new-evidence" v-model="newEvidence" class="msg" rows="3" required minlength="4" maxlength="900"
              placeholder="Record when and where they gave permission for this channel." :disabled="!canReview"></textarea>
            <button class="btn" type="submit" :disabled="!canAdd">{{ open.service ? "Save and prepare draft" : "Save permitted contact" }}</button>
            <button type="button" class="ghost" :disabled="busy" @click="clearContact">Cancel</button>
          </template>
        </form>
        <div v-for="c in open.channels" :key="c.id" class="reach" :class="c.channel">
          <form v-if="open.current && !open.removed_at && !open.contacted_at && !c.allowed && c.needsPermission && c.ref"
            class="review" autocomplete="off" @submit.prevent="grant(c)">
            <div class="reach-head"><Brand :name="brand(c)" :size="22" /><b>{{ label(c) }}</b></div>
            <label :for="'permission-' + c.id">Permission evidence for {{ brand(c) }}</label>
            <p class="muted">Record when and how this person agreed to contact on this channel. Leave blank if permission is unclear.</p>
            <textarea :id="'permission-' + c.id" v-model="evidence[evidenceKey(c)]" class="msg"
              rows="3" required minlength="4" maxlength="900" :disabled="!canReview"></textarea>
            <button class="btn" type="submit" :disabled="!canGrant(c)">Record permission</button>
          </form>
          <p v-else-if="!open.current || open.removed_at || !c.allowed" class="muted">{{ c.channel }} contact unavailable</p>
          <template v-else>
          <div class="reach-head">
            <Brand :name="brand(c)" :size="22" />
            <b>{{ label(c) }}</b>
            <em v-if="c.channel === 'Email'" class="state" :data-state="c.draft?.gmail">{{ draftState(c, open) }}</em>
          </div>
          <p v-if="!open.service" class="muted">Service review required before drafting.</p>
          <p v-else-if="!c.draft" class="muted">No draft available yet.</p>
          <p v-else-if="c.draft.status === 'Rejected' || c.draft.status === 'Revoked'" class="muted">Draft {{ c.draft.status.toLowerCase() }}</p>
          <template v-else-if="c.draft.status === 'Pending' && !open.contacted_at">
            <label :for="'draft-' + c.draft.id">Review draft<span class="subject" v-if="c.draft.subject">{{ c.draft.subject }}</span></label>
            <textarea dir="auto" :id="'draft-' + c.draft.id" class="msg" rows="5" maxlength="1200"
              :value="edits[c.draft.id] ?? c.draft.body" :disabled="!canReview"
              @input="edit(c, $event)"></textarea>
            <div class="actions">
              <button class="btn" :disabled="!canReview || (edits[c.draft.id] ?? c.draft.body).trim().length < 5" @click="decide(c, 'Approved')">Approve draft</button>
              <button class="ghost" :disabled="!canReview" @click="decide(c, 'Rejected')">Reject draft</button>
            </div>
          </template>
          <div v-else>
            <p class="muted">{{ c.draft.status }}</p>
            <p class="msg" dir="auto"><span v-if="c.draft.subject" class="subject">{{ c.draft.subject }}</span>{{ c.draft.correction ?? c.draft.body }}</p>
          </div>
          <div class="actions" v-if="c.draft && approved(c) && c.link && c.link.startsWith('https://')">
            <a v-if="c.channel === 'WhatsApp'" class="btn whatsapp" :href="c.link" target="_blank" rel="noopener noreferrer">
              <Brand name="WhatsApp" :size="16" /> Open WhatsApp
            </a>
            <template v-else-if="c.channel === 'Email'">
              <a v-if="c.draft.presence === 'Sent match' || c.draft.presence === 'Missing'" class="btn" href="https://mail.google.com/mail/u/0/#sent" target="_blank" rel="noopener noreferrer"><Brand name="Gmail" :size="16" /> Check Sent</a>
              <a v-else-if="c.draft.gmail === 'In Gmail'" class="btn" href="https://mail.google.com/mail/u/0/#drafts" target="_blank" rel="noopener noreferrer"><Brand name="Gmail" :size="16" /> Open Gmail drafts</a>
              <a v-else-if="c.draft.gmail !== 'Queued'" class="btn" :href="c.link" target="_blank" rel="noopener noreferrer"><Brand name="Gmail" :size="16" /> Open in Gmail</a>
              <button v-if="gmail && (c.draft.gmail === 'Failed' || c.draft.gmail === 'Not connected')" class="ghost" :disabled="busy" @click="act('gmailRetry', { id: c.draft.id }, false)"><RotateCcw /> Retry save</button>
              <button v-if="c.draft.gmail === 'In Gmail'" class="ghost" :disabled="busy" @click="act('gmailSent', { id: c.draft.id })"><Send /> Mark as sent</button>
              <small v-if="c.draft.presence === 'Sent match'" class="muted">A message with this recipient and subject appears in Sent. Verify it before marking the lead contacted.</small>
              <small v-else-if="c.draft.presence === 'Missing'" class="muted">The saved draft is missing. Check Sent and Trash before preparing another message.</small>
              <small v-else-if="c.draft.gmail === 'In Gmail'" class="muted">Mailbox status is checked periodically. Check Sent before preparing another reply.</small>
            </template>
            <template v-else>
              <button class="ghost" @click="copy(c)"><component :is="copied === c.id ? Check : Copy" /> {{ copied === c.id ? "Copied" : "Copy message" }}</button>
              <a class="btn" :href="c.link" target="_blank" rel="noopener noreferrer"><Brand :name="c.platform" :size="16" /> {{ c.channel === "Platform reply" ? "Open original post" : "Open " + c.platform }}</a>
            </template>
          </div>
          </template>
        </div>
      </div>
      <div class="drawer-foot">
        <p v-if="actionError" role="alert" class="alert">{{ actionError }}</p>
        <div class="seg" role="group" aria-label="Contact status">
          <button :aria-pressed="!open.contacted_at" :disabled="!canLog" @click="setContacted(false)">Not contacted</button>
          <button :aria-pressed="!!open.contacted_at" :disabled="!canLog" @click="setContacted(true)"><Check /> Contacted</button>
        </div>
        <button v-if="!confirmDelete && !open.removed_at" class="ghost danger" :disabled="busy || offline" @click="confirmDelete = true"><Trash2 /> Delete</button>
        <span v-else-if="confirmDelete" class="confirm">
          Remove and suppress contacts?
          <button class="danger solid" :disabled="busy || offline" @click="act('remove', { id: open.id })">Delete</button>
          <button class="ghost" @click="confirmDelete = false">Cancel</button>
        </span>
      </div>
    </aside>
  </Transition>
</template>
