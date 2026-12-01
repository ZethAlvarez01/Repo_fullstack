<script setup lang="ts">
defineOptions({ inheritAttrs: false })

defineProps<{
  project: {
    id: string
    name: string
    kind: string
    text: string
    stack: string
    image?: string
    alt?: string
  }
  active: boolean
}>()

const emit = defineEmits<{ activate: [id: string] }>()
</script>

<template>
  <li>
    <a
      v-bind="$attrs"
      class="work-row"
      :class="{ 'is-active': active }"
      :data-project="project.id"
      @pointerenter="emit('activate', project.id)"
      @focus="emit('activate', project.id)"
    >
      <figure class="shot work-row__shot" :class="`shot--${project.id}`">
        <img v-if="project.image" :src="project.image" :alt="project.alt" width="1600" height="1200" loading="lazy">
        <div v-else class="vpet-screen" role="img" :aria-label="`Vista previa del proyecto ${project.name}`">
          <i class="vpet-digi vpet-digi-left" />
          <span class="vpet-signal"><i /><i /><i /></span>
          <i class="vpet-digi vpet-digi-right" />
          <small>beta link // ready</small>
        </div>
      </figure>
      <div class="work-row__head">
        <h3>{{ project.name }}</h3>
        <svg class="work-row__icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7" /><path d="M8 7h9v9" /></svg>
      </div>
      <p>{{ project.text }}</p>
      <span class="work-row__meta">
        <span>{{ project.kind }}</span>
        <span>{{ project.stack }}</span>
      </span>
    </a>
  </li>
</template>
