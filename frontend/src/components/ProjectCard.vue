<script setup lang="ts">
import { computed } from 'vue'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  project: {
    id: string
    name: string
    kind: string
    text: string
    stack: string
    image?: string
    alt?: string
  }
  index: number
}>()

const tags = computed(() => props.project.stack.split(',').map((tag) => tag.trim()))
</script>

<template>
  <li class="deck__item" :style="{ '--i': index }">
    <a v-bind="$attrs" class="deck-card" :data-world="project.id">
      <div class="deck-card__info">
        <h3>{{ project.name }}</h3>
        <p class="deck-card__kind">{{ project.kind }}</p>
        <p class="deck-card__text">{{ project.text }}</p>
        <ul class="deck-card__tags" aria-label="Tecnologías">
          <li v-for="tag in tags" :key="tag">{{ tag }}</li>
        </ul>
        <span class="deck-card__cta">
          Ver proyecto
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7" /><path d="M8 7h9v9" /></svg>
        </span>
      </div>
      <figure class="deck-card__shot" :class="`shot--${project.id}`">
        <img v-if="project.image" :src="project.image" :alt="project.alt" width="1600" height="1200" loading="lazy">
        <div v-else class="pixel-screen" role="img" :aria-label="`Vista previa del proyecto ${project.name}`">
          <i class="pixel-digi pixel-digi--left" />
          <span class="pixel-signal"><i /><i /><i /></span>
          <i class="pixel-digi pixel-digi--right" />
          <small>beta link // ready</small>
        </div>
      </figure>
    </a>
  </li>
</template>
