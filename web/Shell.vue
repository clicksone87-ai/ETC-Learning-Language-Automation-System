<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from "vue";
import { Inbox, CalendarClock, CheckCircle2, Globe2, RefreshCw } from "@lucide/vue";
import { api, tabs, cache, type Dashboard, type Tab } from "./lib";
import Brand from "./Brand.vue";
import Coverage from "./Coverage.vue";
import LeadList from "./LeadList.vue";
import Operations from "./Operations.vue";
const operations = ref<InstanceType<typeof Operations>>();
const dash = ref<Dashboard>(),
  error = ref(""),
  refreshing = ref(false),
  streamState = ref<"Connecting" | "Live" | "Reconnecting" | "Offline">("Connecting"),
  tab = ref<Tab>(fromHash()),
  version = ref(0);
function fromHash(): Tab {
  const h = location.hash.slice(1);
  return (tabs.find((t) => t[0] === h)?.[0] ?? "overview") as Tab;
}
let request = 0;
async function load(message = "") {
  const id = ++request;
  refreshing.value = true;
  try {
    const result = await api("dash");
    if (id !== request) return;
    dash.value = result;
    error.value = "";
    if (message) {
      toast.value = message;
      clearTimeout(hideToast);
      hideToast = window.setTimeout(() => (toast.value = ""), 4000);
    }
  } catch (e) {
    if (id !== request) return;
    toast.value = "";
    error.value = (e as Error).message;
  } finally {
    if (id === request) refreshing.value = false;
  }
}
function changed(message = "") {
  cache.clear();
  version.value++;
  void load(message);
}
const counts = computed<Partial<Record<Tab, number>>>(() => {
  const t = dash.value?.totals;
  if (!t) return {};
  return { leads: t.open, whatsapp: t.whatsapp, dm: t.socialTotal, email: t.email, contacted: t.contacted };
});
const countries = computed(() => dash.value?.byCountry.map(({ country, leads }) => ({ name: country, leads })) ?? []);
const maxDay = computed(() => Math.max(1, ...(dash.value?.byDay ?? []).map((day) => day.leads)));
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
  burst = window.setTimeout(() => changed("Lead activity updated"), 400);
}
function offline() {
  streamState.value = "Offline";
  clearTimeout(reconnect);
  clearTimeout(burst);
  stream?.close();
}
function connect() {
  clearTimeout(reconnect);
  stream?.close();
  if (!navigator.onLine) return offline();
  if (streamState.value === "Offline") streamState.value = "Reconnecting";
  stream = new EventSource("/api/live");
  stream.onmessage = onLive;
  stream.onerror = () => {
    streamState.value = "Reconnecting";
    // A closed stream will never retry on its own (e.g. after an HTTP error).
    if (stream?.readyState === EventSource.CLOSED)
      reconnect = window.setTimeout(connect, 3000);
  };
  stream.onopen = () => {
    if (streamState.value === "Reconnecting") changed();
    streamState.value = "Live";
  };
}
onMounted(() => {
  void load();
  addEventListener("hashchange", onHash);
  addEventListener("online", connect);
  addEventListener("offline", offline);
  // Expiry and changes missed during a disconnect still need a refresh.
  timer = window.setInterval(changed, 30000);
  connect();
});
onUnmounted(() => {
  removeEventListener("hashchange", onHash);
  removeEventListener("online", connect);
  removeEventListener("offline", offline);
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
    <p v-if="streamState === 'Offline'" role="status" class="alert">Offline. Updates and review actions are paused.</p>
    <div v-else-if="error" role="alert" class="alert">
      {{ error }} {{ dash ? "Showing the last successful update." : "" }}
      <button class="ghost" :disabled="refreshing" @click="changed()"><RefreshCw /> Retry</button>
    </div>
    <p v-else-if="streamState === 'Reconnecting'" role="status" class="alert">Live updates interrupted. Reconnecting…</p>
    <section v-if="tab === 'overview'" class="overview fade">
      <div class="hero">
        <div class="intro">
          <p class="eyebrow">Global English intelligence</p>
          <h1>People asking to learn English, <em>found for you.</em></h1>
          <p class="lede">Review each request, service match and contact permission before approving a message.</p>
          <div v-if="dash" class="updates">
            <button class="ghost" :disabled="refreshing || streamState === 'Offline'"
              @click="changed('Dashboard updated')"><RefreshCw /> {{ refreshing ? "Refreshing…" : "Refresh" }}</button>
            <span>{{ error ? "Last update" : streamState + " · Updated" }}
              <time :datetime="dash.asOf" :title="new Date(dash.asOf).toLocaleString()">{{ new Date(dash.asOf).toLocaleTimeString('en-GB') }}</time>
            </span>
          </div>
          <p v-else-if="!error" class="muted" role="status">Loading dashboard…</p>
        </div>
        <article v-if="dash" class="card goal" aria-labelledby="daily-title">
          <h2 id="daily-title">Daily target <span>Last 24 hours</span></h2>
          <p class="progress"><strong>{{ dash.last24.qualified }}</strong> / {{ dash.target }} qualified leads</p>
          <progress aria-label="Daily qualified lead target" :value="dash.last24.qualified" :max="dash.target"></progress>
          <p class="muted">First seen in the last 24 hours and still qualified.</p>
          <dl>
            <div><dt>Reviewer confirmed</dt><dd>{{ dash.last24.confirmed }}</dd></div>
            <div><dt>Contact permitted</dt><dd>{{ dash.last24.contactable }}</dd></div>
          </dl>
        </article>
        <div v-else-if="!error" class="goal skeleton"></div>
      </div>
      <div class="kpis" v-if="dash">
        <a href="#leads" class="kpi"><Inbox /><span>Open leads</span><strong>{{ dash.totals.open }}</strong></a>
        <a href="#leads" class="kpi"><CalendarClock /><span>New today · PKT</span><strong>{{ dash.totals.today }}</strong></a>
        <a href="#whatsapp" class="kpi"><Brand name="WhatsApp" :size="20" /><span>WhatsApp permitted</span><strong>{{ dash.totals.whatsapp }}</strong></a>
        <a href="#email" class="kpi"><Brand name="Gmail" :size="20" /><span>Email permitted</span><strong>{{ dash.totals.email }}</strong></a>
        <a href="#dm" class="kpi"><Globe2 /><span>Post replies / DMs</span><strong>{{ dash.totals.replies }} / {{ dash.totals.dm }}</strong></a>
        <a href="#contacted" class="kpi"><CheckCircle2 /><span>Contacted</span><strong>{{ dash.totals.contacted }}</strong></a>
      </div>
      <div v-else-if="!error" class="kpis">
        <div v-for="n in 6" :key="n" class="kpi skeleton"></div>
      </div>
      <div v-if="dash" class="availability">
        <p>Each channel counts open leads with permission. A lead may appear in several channels.</p>
        <a href="#email"><Brand name="Gmail" :size="15" />{{ dash.gmail ? "Gmail configured" : "Gmail saves unavailable" }}</a>
      </div>
      <div class="grid" v-if="dash">
        <h2 class="coverage-title">Current qualified leads <span>{{ dash.totals.leads }}</span></h2>
        <Coverage kind="country" :rows="countries" />
        <Coverage kind="language" :rows="dash.byLanguage" />
        <article class="card wide">
          <h2>Current qualified leads by date found · Last 14 days</h2>
          <div class="chart" role="img" :aria-label="'Leads per day: ' + dash.byDay.map(d => d.day + ' ' + d.leads).join(', ')">
            <div v-for="d in dash.byDay" :key="d.day" class="col" :title="d.day + ': ' + d.leads">
              <span v-if="d.leads" :style="{ height: (d.leads / maxDay) * 100 + '%' }"></span>
              <small>{{ d.day.slice(8) }}</small>
            </div>
          </div>
        </article>
      </div>
    </section>
    <LeadList v-else :key="tab" :tab="tab" :version="version" :gmail="!!dash?.gmail" :auto-approve="!!dash?.autoApprove"
      :services="dash?.services ?? []" :offline="streamState !== 'Live' || !!error" @changed="changed()" />
  </main>
  <div class="toast-wrap" role="status" aria-live="polite">
    <Transition name="toast"><p v-if="toast" class="toast">{{ toast }}</p></Transition>
  </div>
</template>

