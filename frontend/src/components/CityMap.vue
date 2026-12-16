<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import type { Map } from 'leaflet'
import 'leaflet/dist/leaflet.css'

const element = ref<HTMLDivElement>()
let map: Map | undefined
let observer: IntersectionObserver | undefined

async function loadMap() {
  const L = await import('leaflet')
  if (!element.value) return
  const cdmx: [number, number] = [19.4326, -99.1332]
  map = L.map(element.value, { scrollWheelZoom: false, attributionControl: false }).setView(cdmx, 12)
  L.control.attribution({ prefix: false }).addTo(map)
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map)
  L.circleMarker(cdmx, { radius: 9, weight: 3, color: 'white', fillColor: '#ef493c', fillOpacity: 1 })
    .bindTooltip('Ciudad de México', { permanent: true, direction: 'top', offset: [0, -10] })
    .addTo(map)
}

onMounted(() => {
  observer = new IntersectionObserver(([entry]) => {
    if (entry?.isIntersecting) {
      observer?.disconnect()
      void loadMap()
    }
  }, { rootMargin: '350px' })
  if (element.value) observer.observe(element.value)
})
onBeforeUnmount(() => {
  observer?.disconnect()
  map?.remove()
})
</script>

<template>
  <div class="map" ref="element" role="region" aria-label="Mapa de Ciudad de México"></div>
</template>

<style scoped>
.map { position: relative; isolation: isolate; height: 248px; background: #ededeb; }
.map :deep(.leaflet-tile-pane) { filter: grayscale(1) contrast(.8) brightness(1.1); }
.map :deep(.leaflet-tooltip) { font: 600 14px 'DM Sans Variable', sans-serif; padding: 6px 12px; border: 0; }
</style>
