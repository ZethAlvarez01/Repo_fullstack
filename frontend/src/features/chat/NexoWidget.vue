<script setup lang="ts">
import { defineAsyncComponent, ref } from 'vue'
import Whatsapp from '../../components/Whatsapp.vue'

const ChatApp = defineAsyncComponent(() => import('./ChatApp.vue'))
const panel = ref<HTMLElement>()
const started = ref(false)
const visible = ref(false)

function toggle(event: ToggleEvent) {
  visible.value = event.newState === 'open'
  // Mantener la instancia al minimizar conserva los hilos, el borrador y el streaming.
  if (visible.value) started.value = true
}
</script>

<template>
  <div class="contact-shortcuts">
    <button class="nexo-launcher" type="button" popovertarget="nexo-panel"
      aria-label="Abrir chat con Zeth IA" aria-haspopup="dialog" :aria-expanded="visible">
      <img src="/nexo.svg" alt="" width="34" height="34">
      <span aria-hidden="true">Habla con Zeth IA</span>
    </button>
    <Whatsapp class="whatsapp-launcher" aria-label="Contactar a Zeth por WhatsApp" />
  </div>
  <div id="nexo-panel" ref="panel" popover="auto" role="dialog" aria-label="Chat con Zeth IA" @beforetoggle="toggle">
    <ChatApp v-if="started" floating :visible="visible" @close="panel?.hidePopover()" />
  </div>
</template>

<style scoped>
.contact-shortcuts, #nexo-panel {
  --inset: clamp(16px, 2vw, 28px);
  position: fixed;
  inset: auto max(var(--inset), env(safe-area-inset-right)) max(var(--inset), env(safe-area-inset-bottom)) auto;
  margin: 0;
  padding: 0;
}
.contact-shortcuts {
  z-index: 55;
  display: grid;
  gap: 12px;
}
.nexo-launcher, .whatsapp-launcher {
  position: relative;
  width: 56px;
  aspect-ratio: 1;
  display: grid;
  place-items: center;
  border-radius: 50%;
  box-shadow: 0 4px 14px #19191924, 0 0 0 2px #ffffffdc;
  transition: transform .2s ease;
}
.nexo-launcher { background: var(--accent); }
.nexo-launcher img { filter: brightness(0) invert(1); }
.whatsapp-launcher { background: #16ad5b; color: white; }
.whatsapp-launcher :deep(svg) { width: 57%; height: 57%; }
.nexo-launcher span {
  position: absolute;
  right: calc(100% + 12px);
  white-space: nowrap;
  background: #19191d;
  color: white;
  font-size: 14px;
  font-weight: 550;
  padding: 7px 13px;
  border-radius: 10px;
  opacity: 0;
  pointer-events: none;
  transition: opacity .2s ease;
}
@media (hover: hover) {
  .contact-shortcuts > :hover { transform: translateY(-3px); }
  .nexo-launcher:hover span { opacity: 1; }
}
.nexo-launcher:focus-visible span { opacity: 1; }
#nexo-panel {
  width: min(410px, 100vw - 2 * var(--inset));
  height: min(620px, 100dvh - 2 * var(--inset));
  background: white;
  border: 1px solid #e6e6e4;
  border-radius: 22px;
  box-shadow: 0 18px 70px #13102138, 0 4px 18px #1310211a;
  overflow: hidden;
}
@media (max-width: 540px) {
  .nexo-launcher, .whatsapp-launcher { width: 48px; }
  .nexo-launcher img { width: 29px; height: 29px; }
  #nexo-panel { inset: auto 0 0; width: 100%; height: min(680px, 100dvh); border: 0; border-radius: 22px 22px 0 0; padding-bottom: env(safe-area-inset-bottom); }
  #nexo-panel::backdrop { background: #0b0b1038; }
}
</style>
