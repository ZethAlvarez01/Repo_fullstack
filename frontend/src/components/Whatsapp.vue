<script setup lang="ts">
import whatsappIcon from '../icons/whatsapp.png'

const telefono = '525547131440'
const mensaje = encodeURIComponent('Hola Zeth, vi tu portafolio y me gustaría platicarte sobre un proyecto.')
const whatsappUrl = `https://wa.me/${telefono}?text=${mensaje}`
</script>

<template>
  <a class="whatsapp-button" :href="whatsappUrl" target="_blank" rel="noopener noreferrer" aria-label="Contactar a Zeth por WhatsApp" title="Escríbeme por WhatsApp">
    <img :src="whatsappIcon" alt="" aria-hidden="true" width="32" height="32">
  </a>
</template>

<style scoped>
.whatsapp-button { position: fixed; right: var(--space-lg); bottom: var(--space-lg); z-index: var(--z-toast); display: grid; place-items: center; width: 52px; height: 52px; border: var(--rule-hair) solid var(--color-rule-2); border-radius: var(--radius-card); background: var(--color-key-face); box-shadow: var(--shadow-key); transition: transform var(--dur-micro) var(--ease-out), box-shadow var(--dur-micro) var(--ease-out); }
.whatsapp-button img { width: 32px; height: 32px; object-fit: contain; }
.whatsapp-button:hover { transform: translateY(-1px); }
.whatsapp-button:active { transform: translateY(3px); box-shadow: var(--shadow-key-press); }
.whatsapp-button:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 4px; }
@media (max-width: 40rem) { .whatsapp-button { right: var(--space-md); bottom: var(--space-md); } }
@media (prefers-reduced-motion: reduce) { .whatsapp-button { transition: none; } }
</style>
