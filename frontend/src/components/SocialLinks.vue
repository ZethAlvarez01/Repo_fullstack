<script setup lang="ts">
import { Mail } from '@lucide/vue'
import Whatsapp from './Whatsapp.vue'
</script>

<template>
  <div class="social">
    <a href="https://github.com/ZethAlvarez01" aria-label="GitHub" title="GitHub" target="_blank" rel="noopener noreferrer">
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
        <path d="M12 .7a11.6 11.6 0 0 0-3.66 22.61c.58.1.79-.25.79-.56v-2.16c-3.23.7-3.91-1.37-3.91-1.37-.53-1.34-1.29-1.7-1.29-1.7-1.06-.72.08-.7.08-.7 1.16.08 1.78 1.2 1.78 1.2 1.04 1.79 2.73 1.27 3.39.97.11-.75.41-1.27.74-1.56-2.58-.29-5.29-1.29-5.29-5.73 0-1.27.45-2.3 1.2-3.12-.12-.29-.52-1.47.12-3.07 0 0 .98-.31 3.2 1.19a11 11 0 0 1 5.82 0c2.22-1.5 3.2-1.19 3.2-1.19.64 1.6.24 2.78.12 3.07a4.5 4.5 0 0 1 1.2 3.12c0 4.45-2.72 5.43-5.3 5.72.41.36.78 1.07.78 2.16v3.17c0 .31.21.67.8.56A11.6 11.6 0 0 0 12 .7"/>
      </svg>
    </a>
    <Whatsapp />
    <a href="mailto:zethalvarezh@hotmail.com" aria-label="Correo electrónico" title="Correo electrónico"><Mail :size="21" :stroke-width="1.9" aria-hidden="true" /></a>
  </div>
</template>

<style scoped>
.social { display: flex; gap: 8px; }
a { display: grid; place-items: center; width: 36px; height: 42px; }
a:hover { color: var(--accent); }
</style>
