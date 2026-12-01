<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import ContactEmail from './components/ContactEmail.vue'
import ProjectCard from './components/ProjectCard.vue'
import SiteHeader from './components/SiteHeader.vue'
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

// Las mismas rutas que las tarjetas del mazo, para el abanico del hero.
const routes: Record<string, string> = {
  lumina: '/lumina.html',
  pulse: '/pulse.html',
  lume: '/lume.html',
  vpet: '/vpet/',
  supadupa: '/supadupa.html',
}

const fanOrder = ['lumina', 'pulse', 'lume', 'vpet', 'supadupa']
const fanProjects = fanOrder.map((id) => projects.find((project) => project.id === id) as Project)

const capabilities = [
  { name: 'Frontend', text: 'Vue, TypeScript, interfaces responsivas y experiencias accesibles.' },
  { name: 'Backend', text: 'APIs, servicios, autenticación y lógica de negocio mantenible.' },
  { name: 'Data Science', text: 'Análisis, transformación y visualización de datos para tomar decisiones.' },
  { name: 'Software Engineering', text: 'Arquitectura, pruebas, integración, despliegue y evolución de productos.' },
]

const scrollProgress = ref(0)
let ticking = false

// El mundo que está justo bajo la barra le presta su color a la página.
// elementFromPoint ve la tarjeta que de verdad está encima en el mazo.
function updateWorld() {
  const header = document.querySelector('.site-header')
  const y = (header?.getBoundingClientRect().bottom ?? 72) + 96
  const world = document.elementFromPoint(window.innerWidth / 2, y)?.closest<HTMLElement>('[data-world]')?.dataset.world
  if (world && document.documentElement.dataset.world !== world) document.documentElement.dataset.world = world
}

function updateScroll() {
  if (ticking) return
  ticking = true
  requestAnimationFrame(() => {
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight
    scrollProgress.value = maxScroll > 0 ? window.scrollY / maxScroll : 0
    updateWorld()
    ticking = false
  })
}

onMounted(() => {
  window.addEventListener('scroll', updateScroll, { passive: true })
  window.addEventListener('resize', updateScroll, { passive: true })
  updateScroll()
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', updateScroll)
  window.removeEventListener('resize', updateScroll)
})
</script>

<template>
  <a class="skip" href="#proyectos">Saltar a los proyectos</a>
  <div class="scroll-progress" aria-hidden="true" :style="{ transform: `scaleX(${scrollProgress})` }" />
  <SiteHeader />

  <main>
    <section id="inicio" class="hero" data-world="home">
      <div class="container hero__grid">
        <div class="hero__text">
          <h1 class="hero__title">Zeth<br>Alvarez</h1>
          <p class="lead">Software engineer en CDMX que construye con Vue, FastAPI y datos.</p>
          <div class="hero__actions">
            <a class="btn btn--solid" href="#proyectos">
              Ver proyectos
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14" /><path d="m19 12-7 7-7-7" /></svg>
            </a>
            <a class="text-link" href="#contacto">
              Escríbeme
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
            </a>
          </div>
        </div>

        <nav class="fan" aria-label="Proyectos">
          <!-- Orden del collage: SupaDupa, la única captura de sitio completa, va al centro y encima. -->
          <a
            v-for="(project, index) in fanProjects"
            :key="project.id"
            class="fan__card"
            :class="`shot--${project.id}`"
            :style="{ '--i': index }"
            :href="routes[project.id]"
            :aria-label="`Abrir ${project.name}`"
          >
            <img v-if="project.image" :src="project.image" alt="" width="1600" height="1200" :fetchpriority="project.id === 'supadupa' ? 'high' : undefined">
            <span v-else class="pixel-screen" aria-hidden="true">
              <i class="pixel-digi pixel-digi--left" />
              <span class="pixel-signal"><i /><i /><i /></span>
              <i class="pixel-digi pixel-digi--right" />
              <small>beta link // ready</small>
            </span>
          </a>
        </nav>
      </div>
    </section>

    <section id="proyectos" class="work" data-world="paper">
      <div class="container">
        <div class="work__head">
          <h2>Proyectos</h2>
          <p class="lead">Cinco productos, cada uno con su propio color. La página cambia con ellos.</p>
        </div>
        <ol class="deck">
          <ProjectCard :project="projects[0]" :index="0" href="/lumina.html" />
          <ProjectCard :project="projects[1]" :index="1" href="/pulse.html" />
          <ProjectCard :project="projects[2]" :index="2" href="/lume.html" />
          <ProjectCard :project="projects[3]" :index="3" href="/vpet/" />
          <ProjectCard id="supadupa" :project="projects[4]" :index="4" href="/supadupa.html" />
        </ol>
      </div>
    </section>

    <section id="sobre-mi" class="about" data-world="paper">
      <div class="container about__grid">
        <h2 class="about__statement">Ideas claras.<br>Código sólido.<br>Productos útiles.</h2>
        <div class="about__copy">
          <p>Soy desarrollador de software enfocado en convertir necesidades reales en interfaces, servicios y sistemas que se sienten simples al usarlos.</p>
          <p>Trabajo desde la experiencia visual hasta la arquitectura, los datos y la entrega del producto.</p>
        </div>
      </div>
    </section>

    <section id="habilidades" class="skills" data-world="paper">
      <div class="container">
        <h2 class="skills__title">Capacidades</h2>
        <ul class="skills__grid">
          <li v-for="capability in capabilities" :key="capability.name">
            <h3>{{ capability.name }}</h3>
            <p>{{ capability.text }}</p>
          </li>
        </ul>
      </div>
    </section>

    <section id="contacto" class="contact" data-world="home">
      <div class="container contact__grid">
        <div class="contact__info">
          <h2>Hagamos algo útil.</h2>
          <a class="email-link" href="mailto:zethalvarezh@hotmail.com">zethalvarezh@hotmail.com</a>
        </div>
        <div class="contact__panel on-paper">
          <ContactEmail />
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer" data-world="paper">
    <div class="container site-footer__inner">
      <p class="site-footer__mark">zeth.dev</p>
      <p>Zeth Alvarez © 2026. Software engineer en CDMX.</p>
      <a class="site-footer__top" href="#inicio">Volver arriba</a>
    </div>
  </footer>

  <Whatsapp />
</template>
