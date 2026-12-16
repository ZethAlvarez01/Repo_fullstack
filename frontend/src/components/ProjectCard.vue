<script setup lang="ts">
import { ArrowUpRight } from '@lucide/vue'

defineProps<{
  project: { name: string; url: string; image: string; description: string }
}>()
</script>

<template>
  <li>
    <a :href="project.url">
      <div class="cover">
        <img :src="project.image" alt="" width="508" height="508" loading="lazy" />
      </div>
      <h3>{{ project.name }}<ArrowUpRight :size="22" :stroke-width="1.7" aria-hidden="true" /></h3>
      <p>{{ project.description }}</p>
    </a>
  </li>
</template>

<style scoped>
a { display: block; }
.cover { background: #f4f4f4; overflow: hidden; }
img { display: block; width: 100%; height: auto; transition: transform .45s ease; }
h3 { display: flex; align-items: center; justify-content: space-between; margin: 18px 0 4px; font-size: 22px; letter-spacing: -.04em; font-weight: 650; }
p { color: #606060; font-size: 15px; }
a:is(:hover, :focus-visible) img { transform: scale(1.045); }
a:is(:hover, :focus-visible) svg { color: var(--accent); }
</style>
