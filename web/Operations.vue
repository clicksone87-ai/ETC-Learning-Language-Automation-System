<script setup lang="ts">
import { ref } from "vue";
import { X, RefreshCw } from "@lucide/vue";
import { api } from "./lib";

type Writer = {
  id: string;
  configured: boolean;
  available: boolean;
  limits: number[];
  managed?: boolean;
  plan?: { outcome: string; attempted: string };
  rpm: number;
  rpd: number;
  tpm: number;
  tpd: number;
  errors: number;
  until_at: string | null;
};
type Source = { name: string; status: string; success: string | null; retry: string | null; nextPoll: string | null; detail?: string };
defineProps<{ confirmed: number; current: number }>();
const dialog = ref<HTMLDialogElement>();
const snapshot = ref<{ writers: Writer[]; sources: Source[] }>();
const error = ref("");
const busy = ref(false);
const timestamp = (value: string) => new Date(value).toLocaleString();
async function refresh() {
  if (busy.value) return;
  busy.value = true;
  error.value = "";
  snapshot.value = undefined;
  try {
    snapshot.value = await api("operations");
  } catch (e) {
    error.value = (e as Error).message;
  } finally {
    busy.value = false;
  }
}
function show() {
  dialog.value?.showModal();
  if (dialog.value) dialog.value.scrollTop = 0;
  void refresh();
}
defineExpose({ show });
</script>

<template>
  <dialog ref="dialog" aria-labelledby="operations-title">
    <div class="heading">
      <h2 id="operations-title">Source health and AI quotas</h2>
      <button class="icon" autofocus aria-label="Close" @click="dialog?.close()"><X /></button>
    </div>
    <div class="content">
      <button class="ghost" :disabled="busy" @click="refresh"><RefreshCw /> Refresh</button>
      <p v-if="busy" role="status">Reading local usage…</p>
      <p v-else-if="error" role="alert">{{ error }}</p>
      <template v-else-if="snapshot">
        <h3>Request review</h3>
        <p class="muted">Reviewers confirmed {{ confirmed }} of {{ current }} current qualified requests. Contact permission is checked separately.</p>
        <h3>AI quotas</h3>
        <p class="muted">Usage for the last minute and 24 hours. Provider-managed accounts follow service limits. Offline rules remain available.</p>
        <section v-for="w in snapshot.writers" :key="w.id">
          <div class="spread">
            <strong>{{ w.id }}</strong>
            <span>{{ !w.configured ? "Not configured" : !w.available ? "Paused" : w.plan?.outcome === "HTTP 429" ? "Ready to retry" : "Available" }}</span>
          </div>
          <dl>
            <div v-for="([label, count], i) in [
              ['Requests / min', w.rpm], ['Requests / day', w.rpd],
              ['Tokens / min', w.tpm], ['Tokens / day', w.tpd]
            ]" :key="i">
              <dt>{{ label }}</dt><dd>{{ count }}<template v-if="!w.managed"> / {{ w.limits[i] }}</template></dd>
            </div>
          </dl>
          <p v-if="w.managed">Provider-managed limits</p>
          <p v-if="w.plan">Search planning · {{ w.plan.outcome === 'ok' ? "Completed" : w.plan.outcome }} · {{ timestamp(w.plan.attempted) }}</p>
          <p v-if="w.errors">Failed calls in 24 hours · {{ w.errors }}</p>
          <p v-if="w.until_at && Date.parse(w.until_at) > Date.now()">Paused until {{ timestamp(w.until_at) }}</p>
        </section>
        <h3>Source health</h3>
        <p class="muted">Social posts stay eligible for up to 7 days. Other web results can be up to 14 days old. The daily target counts first discoveries in the last 24 hours.</p>
        <section v-for="s in snapshot.sources" :key="s.name">
          <div class="spread"><strong>{{ s.name }}</strong><span>{{ s.status }}</span></div>
          <p v-if="s.detail">{{ s.detail }}</p>
          <p class="muted">{{ s.success ? "Last successful run · " + timestamp(s.success) : "No successful run recorded" }}</p>
          <p v-if="s.retry && Date.parse(s.retry) > Date.now()">Next retry after {{ timestamp(s.retry) }}</p>
          <p v-else-if="s.nextPoll && Date.parse(s.nextPoll) > Date.now()">Next scheduled check eligible after {{ timestamp(s.nextPoll) }}</p>
        </section>
      </template>
    </div>
  </dialog>
</template>

<style scoped>
dialog {
  width: min(620px, 94vw);
  max-height: 88dvh;
  color: var(--text);
  background: var(--panel);
  border: 1px solid var(--line-2);
  padding: 0;
  border-radius: 18px;
  overscroll-behavior: contain;
}
dialog::backdrop { background: #030712bb; }
.heading, .spread { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.heading { position: sticky; top: 0; background: var(--panel); border-bottom: 1px solid var(--line); padding: 14px 20px; }
h2 { font-size: 18px; margin: 0; }
h3 { margin: 22px 0 8px; }
.content { padding: 16px 20px; font-size: 14px; }
.spread { flex-wrap: wrap; }
.spread span { color: var(--sky); }
section { padding: 14px 0; border-bottom: 1px solid var(--line); }
dl { display: grid; grid-template-columns: repeat(auto-fit,minmax(116px,1fr)); gap: 10px; margin: 12px 0 0; }
dt { color: var(--muted); font-size: 12px; }
dd { margin: 4px 0 0; font-variant-numeric: tabular-nums; }
p { margin: 6px 0; line-height: 1.5; }
</style>
