<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from "vue";
import { Inbox, CalendarClock, CheckCircle2, Globe2, RefreshCw } from "@lucide/vue";
import { api, tabs, cache, type Tab } from "./lib";
import Brand from "./Brand.vue";
import LeadList from "./LeadList.vue";
import Operations from "./Operations.vue";
const operations = ref<InstanceType<typeof Operations>>();
const dash = ref<any>(null),
  error = ref(""),
  disconnected = ref(false),
  tab = ref<Tab>(fromHash()),
  version = ref(0);
function fromHash(): Tab {
  const h = location.hash.slice(1);
  return (tabs.find((t) => t[0] === h)?.[0] ?? "overview") as Tab;
}
let request = 0;
async function load() {
  const id = ++request;
  try {
    const result = await api("dash");
    if (id !== request) return;
    dash.value = result;
    error.value = "";
  } catch (e) {
    if (id !== request) return;
    error.value = (e as Error).message;
  }
}
function changed() {
  cache.clear();
  version.value++;
  void load();
}
const counts = computed<Record<string, number>>(() => {
  const t = dash.value?.totals ?? {};
  return { leads: t.open, whatsapp: t.whatsapp, dm: t.dm, email: t.email, contacted: t.contacted };
});
const maxSource = computed(() => Math.max(1, ...(dash.value?.bySource ?? []).map((s: any) => s.leads)));
const maxCountry = computed(() => Math.max(1, ...(dash.value?.byCountry ?? []).map((s: any) => s.leads)));
const maxDay = computed(() => Math.max(1, ...(dash.value?.byDay ?? []).map((s: any) => s.leads)));
let timer = 0,
  burst = 0,
  hideToast = 0,
  reconnect = 0,
  stream: EventSource | undefined;
const toast = ref("");
const onHash = () => (tab.value = fromHash());
// New qualified leads and their messages arrive over the live stream; bursts reload once.
function onLive() {
  clearTimeout(burst);
  burst = window.setTimeout(() => {
    changed();
    toast.value = "Lead activity updated";
    clearTimeout(hideToast);
    hideToast = window.setTimeout(() => (toast.value = ""), 4000);
  }, 400);
}
function connect() {
  clearTimeout(reconnect);
  stream?.close();
  stream = new EventSource("/api/live");
  stream.onmessage = onLive;
  stream.onerror = () => {
    disconnected.value = true;
    // A closed stream will never retry on its own (e.g. after an HTTP error).
    if (stream?.readyState === EventSource.CLOSED)
      reconnect = window.setTimeout(connect, 3000);
  };
  stream.onopen = () => {
    if (disconnected.value) changed();
    disconnected.value = false;
  };
}
onMounted(() => {
  void load();
  addEventListener("hashchange", onHash);
  addEventListener("online", connect);
  // Expiry, suppression and edits in other windows may have no live event.
  timer = window.setInterval(changed, 30000);
  connect();
});
onUnmounted(() => {
  removeEventListener("hashchange", onHash);
  removeEventListener("online", connect);
  clearInterval(timer);
  clearTimeout(burst);
  clearTimeout(hideToast);
  clearTimeout(reconnect);
  stream?.close();
});
</script>
<template>
  <header class="top">
    <a class="logo" href="#overview">
      <img src="/mark.svg" alt="" />
      <span>EVOLVING<small>THE CONVERSATION</small></span>
    </a>
    <nav class="tabs" aria-label="Sections">
      <a
        v-for="[id, label] in tabs"
        :key="id"
        :href="'#' + id"
        :aria-current="tab === id ? 'page' : undefined"
      >
        <Brand v-if="id === 'whatsapp'" name="WhatsApp" :size="15" />
        <Brand v-else-if="id === 'email'" name="Gmail" :size="15" />
        {{ label }}
        <b v-if="counts[id]" class="count">{{ counts[id] }}</b>
      </a>
    </nav>
    <button class="status" v-if="dash" type="button" aria-haspopup="dialog"
      title="Source health and AI quotas"
      :aria-label="(!dash.worker ? 'Worker offline' : dash.discovery ? 'Discovering' : 'Discovery off') + ' · Source health and AI quotas'"
      @click="operations?.show()">
      <i :class="{ off: !dash.worker || !dash.discovery }"></i>
      {{ !dash.worker ? "Worker offline" : dash.discovery ? "Discovering" : "Discovery off" }}
    </button>
  </header>
  <Operations ref="operations" :confirmed="dash?.totals.confirmed ?? 0" :current="dash?.totals.leads ?? 0" />
  <main id="main" tabindex="-1">
    <div v-if="error" role="alert" class="alert">
      {{ error }} <button class="ghost" @click="changed"><RefreshCw /> Retry</button>
    </div>
    <p v-else-if="disconnected" role="status" class="alert">Live updates interrupted. Reconnecting…</p>
    <section v-if="tab === 'overview'" class="overview fade">
      <div class="intro">
        <p class="eyebrow">Global English intelligence</p>
        <h1>People asking to learn English, <em>found for you.</em></h1>
        <p class="lede">Review recent requests and check the service match before approving a message.</p>
      </div>
      <div class="kpis" v-if="dash">
        <a href="#leads" class="kpi"><Inbox /><span>Open leads</span><strong>{{ dash.totals.open }}</strong></a>
        <a href="#leads" class="kpi"><CalendarClock /><span>New today</span><strong>{{ dash.totals.today }}</strong></a>
        <a href="#whatsapp" class="kpi"><Brand name="WhatsApp" :size="20" /><span>WhatsApp</span><strong>{{ dash.totals.whatsapp }}</strong></a>
        <a href="#email" class="kpi"><Brand name="Gmail" :size="20" /><span>Gmail</span><strong>{{ dash.totals.email }}</strong></a>
        <a href="#dm" class="kpi"><Globe2 /><span>Social DMs</span><strong>{{ dash.totals.dm }}</strong></a>
        <a href="#contacted" class="kpi"><CheckCircle2 /><span>Contacted</span><strong>{{ dash.totals.contacted }}</strong></a>
      </div>
      <div v-else class="kpis">
        <div v-for="n in 6" :key="n" class="kpi skeleton"></div>
      </div>
      <div class="grid" v-if="dash">
        <article class="card">
          <h2>Leads by source</h2>
          <ul class="bars">
            <li v-for="s in dash.bySource.filter((s: any) => s.leads || s.ready)" :key="s.id">
              <Brand :name="s.id" :size="16" />
              <span class="name">{{ s.name }}</span>
              <span class="track"><span :style="{ width: (s.leads / maxSource) * 100 + '%' }"></span></span>
              <b>{{ s.leads }}</b>
              <small v-if="s.last_error" class="warn" :title="s.last_error">{{ s.last_error }}</small>
            </li>
          </ul>
          <p class="muted small" v-if="dash.bySource.some((s: any) => !s.ready)">
            {{ dash.bySource.filter((s: any) => !s.ready).length }} sources need access or configuration.
          </p>
        </article>
        <article class="card">
          <h2>Leads by country</h2>
          <ul class="bars" v-if="dash.byCountry.length">
            <li v-for="c in dash.byCountry" :key="c.country">
              <Globe2 class="dim" />
              <span class="name">{{ c.country }}</span>
              <span class="track"><span :style="{ width: (c.leads / maxCountry) * 100 + '%' }"></span></span>
              <b>{{ c.leads }}</b>
            </li>
          </ul>
          <p v-else class="empty">No leads yet. Countries appear when a lead shares a phone number.</p>
        </article>
        <article class="card wide">
          <h2>Last 14 days</h2>
          <div class="chart" role="img" :aria-label="'Leads per day: ' + dash.byDay.map((d: any) => d.leads).join(', ')">
            <div v-for="d in dash.byDay" :key="d.day" class="col" :title="d.day + ': ' + d.leads">
              <span :style="{ height: (d.leads / maxDay) * 100 + '%' }"></span>
              <small>{{ d.day.slice(8) }}</small>
            </div>
          </div>
        </article>
      </div>
    </section>
    <LeadList v-else :key="tab" :tab="tab" :version="version" :gmail="!!dash?.gmail"
      :services="dash?.services ?? []" :offline="disconnected || !!error" @changed="changed" />
  </main>
  <div class="toast-wrap" role="status" aria-live="polite">
    <Transition name="toast"><p v-if="toast" class="toast">{{ toast }}</p></Transition>
  </div>
</template>

