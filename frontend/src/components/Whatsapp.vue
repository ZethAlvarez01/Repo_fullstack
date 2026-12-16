<script setup lang="ts">
const mensaje = encodeURIComponent('Hola Zeth, vi tu portafolio y me gustaría platicarte sobre un proyecto.')
</script>

<template>
  <a :href="`https://wa.me/525547131440?text=${mensaje}`" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" title="WhatsApp">
    <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path fill-rule="evenodd" d="M12 1a11 11 0 0 0-9.51 16.53L1 23l5.61-1.47A11 11 0 1 0 12 1m0 1.9a9.1 9.1 0 1 1-4.65 16.92l-.33-.2-3.34.88.9-3.24-.23-.36A9.1 9.1 0 0 1 12 2.9"/>
      <path d="M8.1 6.8c.3 0 .55.04.7.43l1.08 2.55c.1.26.05.44-.08.65l-.79 1c-.21.25-.16.4-.04.62a8.65 8.65 0 0 0 3.94 3.35c.27.12.43.08.6-.13l1.15-1.39c.2-.24.39-.25.66-.15l2.38 1.14c.28.14.42.22.42.45.04.6-.11 1.4-.56 1.9-.63.68-1.92 1.22-3.2.9-2.97-.73-5.19-2.51-7.02-4.82-1.14-1.46-1.62-2.59-1.55-3.72.04-.95.53-1.95 1.31-2.55.26-.2.61-.23 1-.23"/>
    </svg>
  </a>
</template>
