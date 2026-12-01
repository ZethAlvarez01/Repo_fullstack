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
          :class="{ active: activeLink === link.href, 'key key--quiet': link.href === '#contacto' }"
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
.site-header { position: sticky; top: 0; z-index: var(--z-sticky-nav); background: var(--color-paper); border-bottom: var(--rule-hair) solid var(--color-rule); }
.site-header__bar { display: flex; align-items: center; justify-content: space-between; gap: var(--space-lg); min-height: var(--nav-h); }
.brand { display: inline-flex; align-items: center; gap: var(--space-sm); font: 600 var(--text-lg)/1 var(--font-display); letter-spacing: var(--tracking-display); color: var(--color-ink); text-decoration: none; border-radius: var(--radius-input); }
.brand-mark { display: grid; grid-template-columns: repeat(2, var(--space-2xs)); gap: var(--space-3xs); transform: rotate(45deg); }
.brand-mark i { display: block; width: var(--space-2xs); height: var(--space-2xs); background: var(--color-accent); }
.desktop-nav { display: flex; align-items: center; gap: var(--space-xl); }
.desktop-nav a:not(.key), .mobile-nav a { position: relative; color: var(--color-ink-2); font: 500 var(--text-sm)/1 var(--font-display); text-decoration: none; white-space: nowrap; transition: color var(--dur-short) var(--ease-out); }
.desktop-nav a:not(.key)::after { content: ""; position: absolute; left: 0; right: 0; bottom: calc(-1 * var(--space-xs)); height: 2px; background: var(--color-accent); transform: scaleX(0); transform-origin: left center; transition: transform var(--dur-short) var(--ease-out); }
.desktop-nav a:not(.key):hover { color: var(--color-ink); }
.desktop-nav a:not(.key):active { color: var(--color-accent-deep); }
.desktop-nav a.active:not(.key) { color: var(--color-ink); }
.desktop-nav a.active:not(.key)::after { transform: scaleX(1); }
.desktop-nav a:focus-visible, .mobile-nav a:focus-visible, .brand:focus-visible, .menu-toggle:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 4px; }
.desktop-nav .key { min-height: 40px; font-size: var(--text-sm); }
.menu-toggle { display: none; position: relative; width: 44px; height: 44px; border: var(--rule-hair) solid var(--color-rule-2); border-radius: var(--radius-input); background: var(--color-key-face); box-shadow: var(--shadow-key); cursor: pointer; transition: transform var(--dur-micro) var(--ease-out), box-shadow var(--dur-micro) var(--ease-out); }
.menu-toggle:hover { transform: translateY(-1px); }
.menu-toggle:active { transform: translateY(3px); box-shadow: var(--shadow-key-press); }
.menu-toggle span { position: absolute; top: calc(50% - 1px); left: var(--space-sm); right: var(--space-sm); height: 2px; background: var(--color-ink); transition: transform var(--dur-short) var(--ease-out); }
.menu-toggle span:first-child { transform: translateY(-4px); }
.menu-toggle span:last-child { transform: translateY(4px); }
.menu-toggle.open span:first-child { transform: rotate(45deg); }
.menu-toggle.open span:last-child { transform: rotate(-45deg); }
.mobile-nav { display: grid; padding: var(--space-sm) var(--gutter) var(--space-lg); border-top: var(--rule-hair) solid var(--color-rule); background: var(--color-paper); }
.mobile-nav a { padding: var(--space-sm) 0; font-size: var(--text-lg); border-bottom: var(--rule-hair) solid var(--color-rule); }
.mobile-nav a.active { color: var(--color-accent-deep); }
@media (max-width: 60rem) { .desktop-nav { display: none; } .menu-toggle { display: block; } }
@media (min-width: 60.0625rem) { .mobile-nav { display: none !important; } }
@media (prefers-reduced-motion: reduce) { .menu-toggle, .menu-toggle span, .desktop-nav a::after { transition: none; } }
</style>
