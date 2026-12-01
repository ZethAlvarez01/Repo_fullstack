<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const menuOpen = ref(false)
const activeLink = ref('#inicio')

const links = [
  { label: 'Inicio', href: '#inicio' },
  { label: 'Proyectos', href: '#proyectos' },
  { label: 'Sobre mí', href: '#sobre-mi' },
  { label: 'Capacidades', href: '#habilidades' },
  { label: 'Contacto', href: '#contacto' },
]

function selectLink(href: string) {
  activeLink.value = href
  menuOpen.value = false
}

function updateActiveSection() {
  const current = [...links].reverse().find(({ href }) => {
    const section = document.querySelector(href)
    return section && section.getBoundingClientRect().top <= 160
  })
  if (current) activeLink.value = current.href
}

function closeOnEscape(event: KeyboardEvent) {
  if (event.key === 'Escape') menuOpen.value = false
}

onMounted(() => {
  window.addEventListener('scroll', updateActiveSection, { passive: true })
  window.addEventListener('keydown', closeOnEscape)
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', updateActiveSection)
  window.removeEventListener('keydown', closeOnEscape)
})
</script>

<template>
  <header class="site-header">
    <div class="container site-header__bar">
      <a class="brand" href="#inicio" aria-label="Ir al inicio" @click="selectLink('#inicio')">
        <span class="brand-mark" aria-hidden="true"><i /><i /><i /><i /></span>
        <span>zeth.dev</span>
      </a>

      <nav class="desktop-nav" aria-label="Navegación principal">
        <a
          v-for="link in links"
          :key="link.href"
          :class="{ active: activeLink === link.href }"
          :aria-current="activeLink === link.href ? 'true' : undefined"
          :href="link.href"
          @click="selectLink(link.href)"
        >{{ link.label }}</a>
      </nav>

      <button class="menu-toggle" :class="{ open: menuOpen }" type="button" :aria-expanded="menuOpen" aria-controls="mobile-nav" :aria-label="menuOpen ? 'Cerrar menú' : 'Abrir menú'" @click="menuOpen = !menuOpen">
        <span /><span />
      </button>
    </div>

    <nav v-show="menuOpen" id="mobile-nav" class="mobile-nav" aria-label="Navegación móvil">
      <a v-for="link in links" :key="link.href" :class="{ active: activeLink === link.href }" :aria-current="activeLink === link.href ? 'true' : undefined" :href="link.href" @click="selectLink(link.href)">{{ link.label }}</a>
    </nav>
  </header>
</template>

<style scoped>
.site-header { position: sticky; top: 0; z-index: var(--z-sticky-nav); background: var(--w-bg, var(--color-paper)); color: var(--w-ink, var(--color-ink)); border-bottom: var(--rule-hair) solid var(--w-line, var(--color-rule)); transition: background-color var(--dur-long) var(--ease-out), color var(--dur-long) var(--ease-out), border-color var(--dur-long) var(--ease-out); }
.site-header__bar { display: flex; align-items: center; justify-content: space-between; gap: var(--space-lg); min-height: var(--nav-h); }
.brand { display: inline-flex; align-items: center; gap: var(--space-sm); color: inherit; font: 600 var(--text-xl)/1 var(--font-display); letter-spacing: var(--tracking-display); text-decoration: none; border-radius: var(--radius-input); }
.brand-mark { display: grid; grid-template-columns: repeat(2, 5px); gap: var(--space-3xs); transform: rotate(45deg); }
.brand-mark i { display: block; width: 5px; height: 5px; background: currentColor; }
.desktop-nav { display: flex; align-items: center; gap: var(--space-xl); }
.desktop-nav a, .mobile-nav a { position: relative; color: inherit; font: 500 var(--text-md)/1 var(--font-body); text-decoration: none; white-space: nowrap; }
.desktop-nav a::after { content: ""; position: absolute; left: 0; right: 0; bottom: calc(-1 * var(--space-xs)); height: 2px; background: currentColor; transform: scaleX(0); transform-origin: left center; transition: transform var(--dur-short) var(--ease-out); }
.desktop-nav a:hover::after { transform: scaleX(0.35); }
.desktop-nav a.active::after { transform: scaleX(1); }
.desktop-nav a:active { opacity: 0.7; }
.desktop-nav a:focus-visible, .mobile-nav a:focus-visible, .brand:focus-visible, .menu-toggle:focus-visible { outline: 2px solid currentColor; outline-offset: 4px; }
.menu-toggle { display: none; position: relative; width: 48px; height: 48px; border: var(--rule-hair) solid currentColor; border-radius: var(--radius-pill); background: transparent; color: inherit; cursor: pointer; }
.menu-toggle:active { opacity: 0.7; }
.menu-toggle span { position: absolute; top: calc(50% - 1px); left: var(--space-sm); right: var(--space-sm); height: 2px; background: currentColor; transition: transform var(--dur-short) var(--ease-out); }
.menu-toggle span:first-child { transform: translateY(-4px); }
.menu-toggle span:last-child { transform: translateY(4px); }
.menu-toggle.open span:first-child { transform: rotate(45deg); }
.menu-toggle.open span:last-child { transform: rotate(-45deg); }
.mobile-nav { display: grid; padding: var(--space-xs) var(--gutter) var(--space-lg); border-top: var(--rule-hair) solid var(--w-line, var(--color-rule)); }
.mobile-nav a { padding: var(--space-md) 0; font: 500 var(--text-xl)/1.1 var(--font-display); border-bottom: var(--rule-hair) solid var(--w-line, var(--color-rule)); }
.mobile-nav a.active { text-decoration: underline; text-underline-offset: 0.2em; }
@media (max-width: 60rem) { .desktop-nav { display: none; } .menu-toggle { display: block; } }
@media (min-width: 60.0625rem) { .mobile-nav { display: none !important; } }
@media (prefers-reduced-motion: reduce) { .site-header, .menu-toggle span, .desktop-nav a::after { transition: none; } }
</style>
