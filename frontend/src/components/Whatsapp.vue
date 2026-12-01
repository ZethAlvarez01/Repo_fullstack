<script setup lang="ts">
import whatsappIcon from '../icons/whatsapp.png'

const telefono = '525547131440'
const mensaje = encodeURIComponent('Hola Zeth, vi tu portafolio y me gustaría platicarte sobre un proyecto.')
const whatsappUrl = `https://wa.me/${telefono}?text=${mensaje}`
</script>

<template>
  <a class="whatsapp-button" :href="whatsappUrl" target="_blank" rel="noopener noreferrer" aria-label="Contactar a Zeth por WhatsApp" title="Escríbeme por WhatsApp">
    <img :src="whatsappIcon" alt="" aria-hidden="true" width="56" height="56">
  </a>
</template>

<style scoped>
.whatsapp-button { position: fixed; right: var(--space-lg); bottom: var(--space-lg); z-index: var(--z-toast); display: block; border-radius: var(--radius-pill); transition: transform var(--dur-short) var(--ease-out); }
.whatsapp-button img { width: 56px; height: 56px; object-fit: contain; filter: drop-shadow(var(--shadow-icon)); }
.whatsapp-button:hover { transform: translateY(-2px); }
.whatsapp-button:active { transform: translateY(1px); }
.whatsapp-button:focus-visible { outline: 2px solid var(--color-accent); outline-offset: 4px; }
@media (max-width: 40rem) { .whatsapp-button { right: var(--space-md); bottom: var(--space-md); } }
@media (prefers-reduced-motion: reduce) { .whatsapp-button { transition: none; } }
</style>
