<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { Menu, X } from '@lucide/vue'
import SocialLinks from './SocialLinks.vue'

const menuOpen = ref(false)
const toggle = ref<HTMLButtonElement>()
const active = ref('inicio')
const links = [
  { label: 'Inicio', id: 'inicio' },
  { label: 'Proyectos', id: 'proyectos' },
  { label: 'Sobre mí', id: 'sobre-mi' },
  { label: 'Experiencia', id: 'habilidades' },
  { label: 'Contacto', id: 'contacto' },
]

function updateActive() {
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 3) {
    active.value = 'contacto'
    return
  }
  for (const link of links) {
    if ((document.getElementById(link.id)?.getBoundingClientRect().top ?? Infinity) > 150) break
    active.value = link.id
  }
}

function closeMenu() {
  if (!menuOpen.value) return
  menuOpen.value = false
  toggle.value?.focus()
}

onMounted(() => {
  updateActive()
  window.addEventListener('scroll', updateActive, { passive: true })
})
onBeforeUnmount(() => window.removeEventListener('scroll', updateActive))
</script>

<template>
  <header @keydown.esc="closeMenu" @focusout="!($event.currentTarget as HTMLElement).contains($event.relatedTarget as Node) && (menuOpen = false)">
    <div class="container bar">
      <a class="brand" href="#inicio" aria-label="Zeth, inicio" @click="menuOpen = false">zeth<span>.</span></a>
      <button ref="toggle" class="toggle" type="button" :aria-expanded="menuOpen" aria-controls="nav" :aria-label="menuOpen ? 'Cerrar menú' : 'Abrir menú'" @click="menuOpen = !menuOpen">
        <X v-if="menuOpen" /><Menu v-else />
      </button>
      <nav id="nav" :class="{ open: menuOpen }" aria-label="Principal">
        <a v-for="link in links" :key="link.id" :href="'#' + link.id" :aria-current="active === link.id ? 'location' : undefined" @click="menuOpen = false">{{ link.label }}</a>
      </nav>
      <SocialLinks />
    </div>
  </header>
</template>

<style scoped>
header { position: sticky; top: 0; z-index: 50; background: white; }
.bar { height: var(--bar); display: grid; align-items: center; grid-template-columns: 1fr auto 1fr; }
.brand { justify-self: start; }
.social { justify-self: end; margin-right: -7px; }
nav { display: flex; gap: clamp(24px, 3vw, 48px); align-items: center; }
nav a { position: relative; font-size: 15px; line-height: 42px; font-weight: 560; letter-spacing: -.015em; }
nav a::after { content: ''; position: absolute; background: var(--accent); height: 2px; bottom: 2px; inset-inline: 0; transform: scaleX(0); transition: transform .2s; }
nav a:hover::after, nav a[aria-current]::after { transform: scaleX(1); }
.toggle { display: none; }
@media (max-width: 900px) {
  .bar { grid-template-columns: 1fr auto auto; gap: 20px; }
  .toggle { display: grid; place-items: center; width: 40px; height: 44px; margin-right: -8px; grid-column: 3; grid-row: 1; }
  .social { grid-column: 2; grid-row: 1; }
  nav { display: none; position: absolute; top: 100%; inset-inline: 0; padding: 12px 6% 28px; background: white; box-shadow: 0 16px 16px #0000000a; }
  nav.open { display: flex; flex-direction: column; gap: 4px; align-items: start; }
  nav a { font-size: 18px; }
}
</style>
