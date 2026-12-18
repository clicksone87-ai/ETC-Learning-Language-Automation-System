<script setup lang="ts">
import { computed } from "vue";
import { Globe2, Languages } from "@lucide/vue";

const props = defineProps<{
  kind: "country" | "language";
  rows: { name: string; leads: number }[];
}>();
const known = computed(() => props.rows.filter((row) => row.name !== "Unknown" && row.leads > 0));
const unknown = computed(() => props.rows.find((row) => row.name === "Unknown")?.leads ?? 0);
const largest = computed(() => Math.max(1, ...known.value.map((row) => row.leads)));
</script>

<template>
  <article class="card coverage" :aria-labelledby="kind + '-title'">
    <h2 :id="kind + '-title'">
      <Globe2 v-if="kind === 'country'" /><Languages v-else />
      {{ kind === "country" ? "Countries represented" : "Detected post languages" }}
      <b>{{ known.length }}</b>
    </h2>
    <p class="muted">
      {{ kind === "country" ? "From location evidence or phone country codes." : "Estimated from the language of each request." }}
    </p>
    <ul v-if="known.length" class="bars" :tabindex="known.length > 6 ? 0 : undefined" :aria-labelledby="kind + '-title'">
      <li v-for="row in known" :key="row.name">
        <bdi>{{ row.name }}</bdi>
        <span class="track"><span :style="{ width: (row.leads / largest) * 100 + '%' }"></span></span>
        <b>{{ row.leads }}</b>
      </li>
    </ul>
    <p v-if="unknown" class="missing">Unknown {{ kind }} <b>{{ unknown }}</b></p>
    <p v-else-if="!known.length" class="missing">No current qualified leads.</p>
  </article>
</template>
