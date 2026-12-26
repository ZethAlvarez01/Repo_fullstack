<script setup lang="ts">
import { ref, useId } from 'vue'
import { ArrowUpRight, Info, X } from '@lucide/vue'

defineProps<{
  project: {
    name: string
    url: string
    image: string
    summary: string
    description: string
    goal: string
    tools: string[]
  }
}>()

const open = ref(false)
const detailsId = useId()

function pointer(event: PointerEvent, inside: boolean) {
  if (event.pointerType === 'mouse' && window.matchMedia('(hover: hover)').matches) {
    open.value = inside
  }
}

function focusLink(event: FocusEvent) {
  if ((event.target as HTMLElement).matches(':focus-visible')) open.value = true
}
</script>

<template>
  <li class="project" :class="{ open }"
    @pointerenter="pointer($event, true)" @pointerleave="pointer($event, false)"
    @keydown.esc="open = false" @focusout="!($event.currentTarget as HTMLElement).contains($event.relatedTarget as Node) && (open = false)">
    <a :href="project.url" :aria-label="'Abrir ' + project.name" :aria-describedby="detailsId" @focus="focusLink">
      <div class="cover">
        <img :src="project.image" alt="" width="508" height="508" loading="lazy" />
        <div class="details" :id="detailsId">
          <p>{{ project.description }}</p>
          <h4>Objetivo</h4>
          <p>{{ project.goal }}</p>
          <h4>Herramientas</h4>
          <ul>
            <li v-for="tool in project.tools" :key="tool">{{ tool }}</li>
          </ul>
        </div>
      </div>
      <h3>{{ project.name }}<ArrowUpRight :size="22" :stroke-width="1.7" aria-hidden="true" /></h3>
      <p class="summary">{{ project.summary }}</p>
    </a>
    <button type="button" class="info" :aria-expanded="open" :aria-controls="detailsId"
      :aria-label="(open ? 'Ocultar detalles de ' : 'Ver detalles de ') + project.name" @click="open = !open">
      <X v-if="open" :size="20" aria-hidden="true" />
      <Info v-else :size="20" aria-hidden="true" />
    </button>
  </li>
</template>

<style scoped>
.project { position: relative; container-type: inline-size; }
a { display: block; }
.cover { position: relative; background: #f4f4f4; overflow: hidden; }
img { display: block; width: 100%; height: auto; aspect-ratio: 1; object-fit: cover; object-position: right; transition: transform .45s ease; }
h3 { display: flex; align-items: center; justify-content: space-between; margin: 18px 0 4px; font-size: 22px; letter-spacing: -.04em; font-weight: 650; }
.summary { color: #606060; font-size: 15px; }
.details {
  position: absolute;
  inset: 3%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 5%;
  background: rgb(255 255 255 / 97%);
  border-radius: 8px;
  font-size: clamp(14px, 4.25cqw, 17px);
  line-height: 1.4;
  letter-spacing: -.015em;
  opacity: 0;
  visibility: hidden;
  transform: translateY(8px);
  transition: opacity .22s, transform .22s, visibility .22s;
}
.details h4 { margin: 3.3cqw 0 1cqw; font-size: .93em; font-weight: 750; }
.details ul { display: flex; flex-wrap: wrap; list-style: none; padding: 0; gap: 5px; }
.details li { font-size: clamp(12px, 3.5cqw, 14px); font-weight: 550; padding: 4px 10px; background: #1919190e; border-radius: 20px; }
.open .details { opacity: 1; visibility: visible; transform: none; }
.open img { transform: scale(1.06); }
.open h3 svg { color: var(--accent); }
.info { display: none; }
@media (any-pointer: coarse), (hover: none) {
  .info {
    display: grid;
    position: absolute;
    top: 8px;
    right: 8px;
    width: 40px;
    height: 40px;
    place-items: center;
    border-radius: 50%;
    background: white;
    box-shadow: 0 2px 10px #19191914;
  }
  .details p:first-child { padding-right: 38px; }
}
@container (max-width: 340px) {
  .details { inset: 2%; padding: 4%; font-size: 14px; line-height: 1.32; }
  .details h4 { margin-top: 2.5cqw; }
  .details li { padding: 3px 8px; }
}
</style>
