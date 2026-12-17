<script setup lang="ts">
import { computed } from "vue";
import { brands } from "./lib";
// Logos are decorative unless a label is passed, so screen readers don't repeat "WhatsApp WhatsApp".
const props = defineProps<{ name: string; size?: number; label?: string }>();
const icon = computed(() => brands[props.name]);
// Near-black brand colours (X) would vanish on the dark theme, so they use the text colour.
const fill = computed(() =>
  icon.value && parseInt(icon.value.hex, 16) > 0x222222 ? "#" + icon.value.hex : "currentColor",
);
</script>
<template>
  <svg
    v-if="icon"
    class="brand-icon"
    viewBox="0 0 24 24"
    :width="size || 18"
    :height="size || 18"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="label ? undefined : 'true'"
  >
    <path :d="icon.path" :fill="fill" />
  </svg>
  <svg
    v-else
    class="brand-icon"
    viewBox="0 0 24 24"
    :width="size || 18"
    :height="size || 18"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    :role="label ? 'img' : undefined"
    :aria-label="label"
    :aria-hidden="label ? undefined : 'true'"
  >
    <circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
  </svg>
</template>
