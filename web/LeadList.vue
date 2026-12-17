<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted } from "vue";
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
const props = defineProps<{ tab: string; version: number; gmail: boolean }>();
const emit = defineEmits<{ changed: [] }>();
const rows = ref<Lead[]>(cache.get(props.tab)?.rows ?? []),
  total = ref(cache.get(props.tab)?.total ?? 0),
  page = ref(1),
  q = ref(""),
  loading = ref(!cache.has(props.tab)),
  error = ref(""),
  open = ref<Lead | null>(null),
  confirmDelete = ref(false),
  busy = ref(false),
  copied = ref(0),
  close = ref<HTMLButtonElement>();
const title = computed(() => tabs.find((t) => t[0] === props.tab)?.[1] ?? "Leads");
const focus = computed<Channel["channel"] | null>(() =>
  props.tab === "whatsapp" ? "WhatsApp" : props.tab === "email" ? "Email" : props.tab === "dm" ? "Social" : null,
);
async function load(next = 1) {
  loading.value = !rows.value.length || next > 1;
  try {
    const r = await list(props.tab, next, q.value);
    rows.value = next === 1 ? r.rows : rows.value.concat(r.rows);
    total.value = r.total;
    page.value = next;
    if (next === 1 && !q.value) cache.set(props.tab, { ...r, page: 1 });
    error.value = "";
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    loading.value = false;
  }
}
let typing = 0;
watch(q, () => {
  clearTimeout(typing);
  typing = window.setTimeout(() => load(), 220);
});
watch(() => props.version, () => load());
onMounted(() => load());
function show(l: Lead) {
  open.value = l;
  confirmDelete.value = false;
  void nextTick(() => close.value?.focus());
}
function hide() {
  open.value = null;
}
const label = (c: Channel) =>
  c.channel === "WhatsApp" ? c.ref : c.channel === "Email" ? c.ref : handle(c.ref);
const brand = (c: Channel) => (c.channel === "Email" ? "Gmail" : c.platform);
async function act(action: string, extra: object, leave = true) {
  busy.value = true;
  try {
    await api("action", { action, ...extra });
    if (leave && open.value) {
      const id = open.value.id;
      rows.value = rows.value.filter((r) => r.id !== id);
      total.value = Math.max(0, total.value - 1);
      hide();
    }
    emit("changed");
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}
const setContacted = (on: boolean) => {
  if (!open.value || !!open.value.contacted_at === on) return;
  void act("contacted", { id: open.value.id, on }, props.tab !== "contacted" || !on);
};
async function copy(c: Channel) {
  await navigator.clipboard.writeText(c.draft?.body ?? "");
  copied.value = c.id;
  setTimeout(() => (copied.value = 0), 1600);
}
const gmailState = (c: Channel) =>
  ({
    "In Gmail": "In your Gmail drafts",
    Queued: "Saving to Gmail…",
    Failed: "Gmail save failed",
    Sent: "Sent",
    "Not connected": "Gmail not connected",
  })[c.draft?.gmail ?? ""] ?? "Draft ready";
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
        <input v-model="q" type="search" placeholder="Search posts, countries, sources" aria-label="Search leads" />
      </label>
    </div>
    <div v-if="tab === 'email'" class="note">
      <Brand name="Gmail" :size="20" />
      <p v-if="gmail">
        These emails are in your Gmail drafts at <b>confident@evolvingtheconversation.com</b>. Send them from Gmail, then mark each as sent here.
        <a href="https://mail.google.com/mail/u/?authuser=confident@evolvingtheconversation.com#drafts" target="_blank" rel="noopener">Open Gmail drafts <ExternalLink /></a>
      </p>
      <p v-else>
        Gmail is not connected yet, so each email opens pre-written in Gmail. Add the App Password for confident@evolvingtheconversation.com and new emails go straight into your Gmail drafts.
      </p>
    </div>
    <div v-if="error" role="alert" class="alert">{{ error }}</div>
    <ul class="rows" v-if="rows.length">
      <li v-for="(l, i) in rows" :key="l.id" :style="{ '--i': Math.min(i, 12) }">
        <button class="row" @click="show(l)">
          <span class="src"><Brand :name="l.source" :size="20" :label="l.source_name" /></span>
          <span class="main">
            <span class="meta">
              <b>{{ l.author || "Someone on " + l.source_name }}</b>
              <span v-if="l.country" class="chip"><MapPin />{{ l.country }}</span>
              <span v-if="l.need" class="chip">{{ l.need }}</span>
              <span v-if="l.synthetic" class="chip demo">SYNTHETIC</span>
              <span v-if="l.removed_at" class="chip gone">Removed</span>
              <time :datetime="tab === 'contacted' ? l.contacted_at! : l.created">{{ ago(tab === "contacted" ? l.contacted_at! : l.created) }}</time>
            </span>
            <span class="text">{{ l.body }}</span>
            <span class="contacts" v-if="l.channels.length">
              <span
                v-for="c in focus ? l.channels.filter((c) => c.channel === focus) : l.channels"
                :key="c.id"
                class="contact"
                :class="c.channel"
              >
                <Brand :name="brand(c)" :size="15" />{{ label(c) }}
                <em v-if="tab === 'email'" class="state" :data-state="c.draft?.gmail">{{ gmailState(c) }}</em>
              </span>
            </span>
          </span>
        </button>
      </li>
    </ul>
    <div v-else-if="loading" class="rows">
      <div v-for="n in 6" :key="n" class="skeleton line"></div>
    </div>
    <div v-else class="empty">
      <Inbox />
      <p>{{ q ? "No leads match your search." : tab === "contacted" ? "Leads you mark as contacted appear here." : "No leads here yet. Discovery keeps checking." }}</p>
    </div>
    <button v-if="rows.length < total" class="ghost more" :disabled="loading" @click="load(page + 1)">
      {{ loading ? "Loading…" : "Show more" }}
    </button>
  </section>
  <Transition name="shade"><div v-if="open" class="shade" @click="hide"></div></Transition>
  <Transition name="drawer">
    <aside v-if="open" class="drawer" role="dialog" aria-modal="true" :aria-label="'Lead from ' + open.source_name" @keydown.esc="hide">
      <div class="drawer-head">
        <span class="src"><Brand :name="open.source" :size="22" /></span>
        <div>
          <b>{{ open.author || "Someone on " + open.source_name }}</b>
          <small>{{ open.source_name }} · {{ ago(open.created) }}</small>
        </div>
        <button ref="close" class="icon" aria-label="Close" @click="hide"><X /></button>
      </div>
      <div class="drawer-body">
        <blockquote>{{ open.body }}</blockquote>
        <a v-if="open.url" class="link" :href="open.url" target="_blank" rel="noopener noreferrer">Open original post <ExternalLink /></a>
        <dl class="facts">
          <div><dt><MapPin /> Country</dt><dd>{{ open.country || "Unknown" }}</dd></div>
          <div><dt><Languages /> Language</dt><dd>{{ open.language }}</dd></div>
          <div><dt><Target /> Need</dt><dd>{{ open.need || "General English" }}</dd></div>
        </dl>
        <h2>Contact</h2>
        <p v-if="!open.channels.length" class="muted">No phone, email or profile link was shared in this post. Reply on the original post instead.</p>
        <div v-for="c in open.channels" :key="c.id" class="reach" :class="c.channel">
          <div class="reach-head">
            <Brand :name="brand(c)" :size="22" />
            <b>{{ label(c) }}</b>
            <em v-if="c.channel === 'Email'" class="state" :data-state="c.draft?.gmail">{{ gmailState(c) }}</em>
          </div>
          <p v-if="c.draft" class="msg"><span v-if="c.draft.subject" class="subject">{{ c.draft.subject }}</span>{{ c.draft.body }}</p>
          <p v-else class="muted">Writing a personalised message…</p>
          <div class="actions" v-if="c.draft">
            <a v-if="c.channel === 'WhatsApp'" class="btn whatsapp" :href="c.link" target="_blank" rel="noopener">
              <Brand name="WhatsApp" :size="16" /> Send on WhatsApp
            </a>
            <template v-else-if="c.channel === 'Email'">
              <a v-if="c.draft.gmail === 'In Gmail' || c.draft.gmail === 'Sent'" class="btn" href="https://mail.google.com/mail/u/?authuser=confident@evolvingtheconversation.com#drafts" target="_blank" rel="noopener"><Brand name="Gmail" :size="16" /> Open Gmail drafts</a>
              <a v-else class="btn" :href="c.link" target="_blank" rel="noopener"><Brand name="Gmail" :size="16" /> Open in Gmail</a>
              <button v-if="c.draft.gmail === 'Failed'" class="ghost" :disabled="busy" @click="act('gmailRetry', { id: c.draft.id }, false)"><RotateCcw /> Retry save</button>
              <button v-if="c.draft.gmail !== 'Sent'" class="ghost" :disabled="busy" @click="act('gmailSent', { id: c.draft.id })"><Send /> Mark as sent</button>
            </template>
            <template v-else>
              <button class="ghost" @click="copy(c)"><component :is="copied === c.id ? Check : Copy" /> {{ copied === c.id ? "Copied" : "Copy message" }}</button>
              <a class="btn" :href="c.link" target="_blank" rel="noopener noreferrer"><Brand :name="c.platform" :size="16" /> Open {{ c.platform }}</a>
            </template>
          </div>
        </div>
      </div>
      <div class="drawer-foot">
        <div class="seg" role="group" aria-label="Contact status">
          <button :aria-pressed="!open.contacted_at" :disabled="busy" @click="setContacted(false)">Not contacted</button>
          <button :aria-pressed="!!open.contacted_at" :disabled="busy" @click="setContacted(true)"><Check /> Contacted</button>
        </div>
        <button v-if="!confirmDelete && !open.removed_at" class="ghost danger" @click="confirmDelete = true"><Trash2 /> Delete</button>
        <span v-else-if="confirmDelete" class="confirm">
          Remove permanently?
          <button class="danger solid" :disabled="busy" @click="act('remove', { id: open.id })">Delete</button>
          <button class="ghost" @click="confirmDelete = false">Cancel</button>
        </span>
      </div>
    </aside>
  </Transition>
</template>
