<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import ContactEmail from './components/ContactEmail.vue'
import HeroField from './components/HeroField.vue'
import SiteHeader from './components/SiteHeader.vue'
import WorkRow from './components/WorkRow.vue'
import Whatsapp from './components/Whatsapp.vue'
import luminaImage from './assets/projects/lumina-ribbon.png'
import pulseImage from './assets/projects/pulse-race.png'
import lumeImage from './assets/projects/lume-beauty.png'
import supadupaImage from './assets/projects/supadupa-soap.png'

type Project = {
  id: string
  name: string
  kind: string
  text: string
  stack: string
  image?: string
  alt?: string
}

const projects: Project[] = [
  {
    id: 'lumina',
    name: 'Lúmina',
    kind: 'Estudio digital',
    text: 'Una experiencia editorial inmersiva donde la identidad y la tecnología construyen una atmósfera propia.',
    stack: 'Vue, interacción, UI',
    image: luminaImage,
    alt: 'Vista previa del proyecto Lúmina',
  },
  {
    id: 'pulse',
    name: 'Pulse Events',
    kind: 'Eventos deportivos',
    text: 'Una plataforma deportiva dinámica con recorridos, eventos anteriores y próximas experiencias.',
    stack: 'Vue, scroll, experiencia web',
    image: pulseImage,
    alt: 'Vista previa del proyecto Pulse Events',
  },
  {
    id: 'lume',
    name: 'Lumé',
    kind: 'Belleza consciente',
    text: 'Una experiencia delicada de autocuidado con un espejo interactivo que utiliza la cámara del dispositivo.',
    stack: 'Vue, cámara, experiencia web',
    image: lumeImage,
    alt: 'Vista previa del proyecto Lumé',
  },
  {
    id: 'vpet',
    name: 'Digimon Alpha',
    kind: 'Hardware y web',
    text: 'Batallas reales entre V-Pets y rivales web mediante Beta Link, WebUSB y protocolos de distintas familias.',
    stack: 'Vue, WebUSB, FastAPI',
  },
  {
    id: 'supadupa',
    name: 'SupaDupa Soap',
    kind: 'Producto escolar',
    text: 'Una experiencia de marca para un jabón termocrómico con empaque plantable, instructivo y compra simulada.',
    stack: 'Vue, identidad, e-commerce',
    image: supadupaImage,
    alt: 'Vista previa del proyecto SupaDupa Soap',
  },
]

const capabilities = [
  { name: 'Frontend', text: 'Vue, TypeScript, interfaces responsivas y experiencias accesibles.' },
  { name: 'Backend', text: 'APIs, servicios, autenticación y lógica de negocio mantenible.' },
  { name: 'Data Science', text: 'Análisis, transformación y visualización de datos para tomar decisiones.' },
  { name: 'Software Engineering', text: 'Arquitectura, pruebas, integración, despliegue y evolución de productos.' },
]

// Las mismas rutas que las filas, para el lienzo del hero y la vista previa.
const routes: Record<string, string> = {
  lumina: '/lumina.html',
  pulse: '/pulse.html',
  lume: '/lume.html',
  vpet: '/vpet/',
  supadupa: '/supadupa.html',
}

const activeProject = ref(projects[0].id)
const scrollProgress = ref(0)
let rowWatcher: IntersectionObserver | undefined
let ticking = false

function setActive(id: string) {
  activeProject.value = id
}

function updateScroll() {
  if (ticking) return
  ticking = true
  requestAnimationFrame(() => {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight
    scrollProgress.value = maxScroll > 0 ? window.scrollY / maxScroll : 0
    ticking = false
  })
}

onMounted(() => {
  window.addEventListener('scroll', updateScroll, { passive: true })
  window.addEventListener('resize', updateScroll, { passive: true })
  updateScroll()

  // La fila que cruza el centro de la pantalla manda la vista previa fija.
  rowWatcher = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const id = (entry.target as HTMLElement).dataset.project
      if (entry.isIntersecting && id) setActive(id)
    })
  }, { rootMargin: '-45% 0px -45% 0px' })
  document.querySelectorAll('[data-project]').forEach((row) => rowWatcher?.observe(row))
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', updateScroll)
  window.removeEventListener('resize', updateScroll)
  rowWatcher?.disconnect()
})
</script>

<template>
  <a class="skip" href="#proyectos">Saltar a los proyectos</a>
  <div class="scroll-progress" aria-hidden="true" :style="{ transform: `scaleX(${scrollProgress})` }" />
  <SiteHeader />

  <main>
    <section id="inicio" class="hero">
      <HeroField :lanes="projects.map((project) => ({ name: project.name, href: routes[project.id] }))" />
      <div class="container hero__inner">
        <h1 class="hero__title" data-field-avoid>Zeth Alvarez</h1>
        <div class="hero__foot">
          <p class="lead" data-field-avoid>Construyo productos digitales claros y funcionales, del frontend a los datos.</p>
          <a class="key key--primary" href="#proyectos" data-field-avoid="rail">Ver proyectos</a>
        </div>
      </div>
    </section>

    <section id="proyectos" class="work">
      <div class="container">
        <h2 class="work__title">Proyectos</h2>

        <div class="work__grid">
          <div class="work__preview" aria-hidden="true">
            <a class="work__stage cut" :href="routes[activeProject]" tabindex="-1">
              <figure
                v-for="project in projects"
                :key="project.id"
                class="shot"
                :class="[`shot--${project.id}`, { 'is-active': activeProject === project.id }]"
              >
                <img v-if="project.image" :src="project.image" alt="" width="1600" height="1200">
                <div v-else class="vpet-screen">
                  <i class="vpet-digi vpet-digi-left" />
                  <span class="vpet-signal"><i /><i /><i /></span>
                  <i class="vpet-digi vpet-digi-right" />
                  <small>beta link // ready</small>
                </div>
              </figure>
            </a>
          </div>

          <ol class="work__list">
            <WorkRow :project="projects[0]" :active="activeProject === 'lumina'" href="/lumina.html" @activate="setActive" />
            <WorkRow :project="projects[1]" :active="activeProject === 'pulse'" href="/pulse.html" @activate="setActive" />
            <WorkRow :project="projects[2]" :active="activeProject === 'lume'" href="/lume.html" @activate="setActive" />
            <WorkRow :project="projects[3]" :active="activeProject === 'vpet'" href="/vpet/" @activate="setActive" />
            <WorkRow id="supadupa" :project="projects[4]" :active="activeProject === 'supadupa'" href="/supadupa.html" @activate="setActive" />
          </ol>
        </div>
      </div>
    </section>

    <section id="sobre-mi" class="about">
      <div class="container about__grid">
        <h2 class="about__statement">Ideas claras.<br>Código sólido.<br>Productos útiles.</h2>
        <div class="about__copy">
          <p>Soy desarrollador de software enfocado en convertir necesidades reales en interfaces, servicios y sistemas que se sienten simples al usarlos.</p>
          <p>Trabajo desde la experiencia visual hasta la arquitectura, los datos y la entrega del producto.</p>
        </div>
      </div>
    </section>

    <section id="habilidades" class="skills">
      <div class="container">
        <h2 class="skills__title">Capacidades</h2>
        <ol class="skills__list">
          <li v-for="capability in capabilities" :key="capability.name">
            <h3>{{ capability.name }}</h3>
            <p>{{ capability.text }}</p>
          </li>
        </ol>
      </div>
    </section>

    <section id="contacto" class="contact">
      <div class="container contact__grid">
        <div class="contact__info">
          <h2>Hagamos algo útil.</h2>
          <a class="email-link" href="mailto:zethalvarezh@hotmail.com">
            <span>zethalvarezh@hotmail.com</span>
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7" /><path d="M8 7h9v9" /></svg>
          </a>
        </div>
        <div class="contact__panel cut">
          <ContactEmail />
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container site-footer__inner">
      <p class="site-footer__mark">zeth.dev</p>
      <p class="site-footer__note">Zeth Alvarez © 2026. Software engineer en CDMX.</p>
      <a class="site-footer__top" href="#inicio">Volver arriba</a>
    </div>
  </footer>

  <Whatsapp />
</template>
