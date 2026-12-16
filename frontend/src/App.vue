<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowDown, ArrowUp, ArrowUpRight, BrainCircuit, CodeXml, Database, Download, FileText, MapPin } from '@lucide/vue'
import ContactEmail from './components/ContactEmail.vue'
import CityMap from './components/CityMap.vue'
import ProjectCard from './components/ProjectCard.vue'
import SiteHeader from './components/SiteHeader.vue'
import SocialLinks from './components/SocialLinks.vue'
import NexoWidget from './features/chat/NexoWidget.vue'
import portrait from './assets/portfolio/zeth.webp'
import lumina from './assets/portfolio/lumina.webp'
import pulse from './assets/portfolio/pulse.webp'
import lume from './assets/portfolio/lume.webp'
import soap from './assets/portfolio/supadupa.webp'
import chat from './assets/portfolio/chat.webp'
import vpet from './assets/portfolio/vpet.webp'

const categories = ['Todos', 'Web', 'IA', 'Hardware']
const selected = ref('Todos')
const projects = [
  { name: 'Pulse Events', category: 'Web', description: 'Calendario de eventos deportivos', image: pulse, url: '/pulse/' },
  { name: 'Lúmina', category: 'Web', description: 'Portafolio de un estudio creativo', image: lumina, url: '/lumina.html' },
  { name: 'Lumé', category: 'Web', description: 'Espejo virtual para el cuidado de la piel', image: lume, url: '/lume.html' },
  { name: 'SupaDupa Soap', category: 'Web', description: 'Tienda de jabón termocrómico', image: soap, url: '/supadupa.html' },
  { name: 'Nexo', category: 'IA', description: 'Asistente de IA con Ollama', image: chat, url: '/chat/' },
  { name: 'Digimon Alpha', category: 'Hardware', description: 'Conexión de mascotas virtuales por USB', image: vpet, url: '/vpet/' },
]
const filtered = computed(() => projects.filter(p => selected.value === 'Todos' || p.category === selected.value))
const documents = [
  { name: 'Currículum', language: 'Español', lang: 'es', url: '/Zeth-Alvarez-CV-ES.pdf' },
  { name: 'Currículum', language: 'Inglés', lang: 'en', url: '/Zeth-Alvarez-CV.pdf' },
  { name: 'Carta de presentación', language: 'Inglés', lang: 'en', url: '/Zeth-Alvarez-Cover-Letter.pdf' },
]
const toolGroups = [
  { name: 'Datos', icon: Database, tools: ['Python', 'SQL', 'BigQuery', 'Airflow', 'Dataiku'] },
  { name: 'Web', icon: CodeXml, tools: ['Vue', 'TypeScript', 'FastAPI', 'MongoDB'] },
  { name: 'IA', icon: BrainCircuit, tools: ['RAG', 'Búsqueda vectorial', 'Modelos de lenguaje'] },
]
</script>

<template>
  <a class="skip" href="#proyectos">Saltar a los proyectos</a>
  <SiteHeader />
  <main>
    <section id="inicio" class="hero">
      <div class="container hero-inner">
        <div class="intro">
          <p class="hello">Hola, soy</p>
          <h1>Zeth Álvarez<span>.</span></h1>
          <p class="role">Ingeniero de software y datos</p>
          <a class="location" href="#mapa"><MapPin :size="18" aria-hidden="true" />Ciudad de México</a>
          <div class="actions">
            <a class="primary" href="#proyectos">Ver proyectos <ArrowDown :size="18" aria-hidden="true" /></a>
            <a class="text-link" href="#sobre-mi" aria-label="CV y carta de presentación">CV y carta <FileText :size="17" aria-hidden="true" /></a>
          </div>
        </div>
        <div class="portrait">
          <img :src="portrait" alt="Zeth Álvarez con gorra y audífonos" width="1254" height="1254" fetchpriority="high">
          <svg class="rays" viewBox="0 0 80 80" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" aria-hidden="true">
            <path d="M9 37Q12 22 17 9M30 48Q44 30 61 17M43 68Q56 62 74 61"/>
          </svg>
        </div>
      </div>
    </section>
    <section id="proyectos" class="container section">
      <div class="gallery-heading">
        <h2>Proyectos<span>.</span></h2>
        <div class="filters" role="group" aria-label="Filtrar proyectos">
          <button v-for="category in categories" :key="category" type="button" :aria-pressed="category === selected" @click="selected = category">{{ category }}</button>
        </div>
      </div>
      <ul class="gallery" aria-live="polite">
        <ProjectCard v-for="project in filtered" :key="project.url" :project="project" />
      </ul>
    </section>
    <section id="sobre-mi" class="about">
      <div class="container section split">
        <div>
          <h2>Sobre mí<span>.</span></h2>
          <ul class="documents" aria-label="CV y carta de presentación">
            <li v-for="doc in documents" :key="doc.url">
              <a class="document-open" :href="doc.url" :hreflang="doc.lang" type="application/pdf"
                target="_blank" rel="noopener noreferrer" title="Abrir PDF en otra pestaña">
                <span>{{ doc.name }} <ArrowUpRight :size="16" aria-hidden="true" /></span>
                <small>{{ doc.language }} · PDF</small>
              </a>
              <a class="document-download" :href="doc.url" download
                :aria-label="`Descargar ${doc.name.toLowerCase()} en ${doc.language.toLowerCase()} (PDF)`"
                title="Descargar PDF">
                <Download :size="19" aria-hidden="true" />
              </a>
            </li>
          </ul>
          <a class="text-link" href="https://github.com/ZethAlvarez01" target="_blank" rel="noopener noreferrer">GitHub <ArrowUpRight :size="18" /></a>
        </div>
        <div class="bio">
          <p>Soy Zeth Álvarez Hernández, ingeniero en Sistemas Computacionales por la ESCOM del IPN. Llevo más de cinco años desarrollando software y automatizando procesos de datos.</p>
          <p>Trabajo con las personas que usan el software para entender qué les quita tiempo. En Walmart México desarrollé un sistema para validar documentos y generar órdenes de compra cuando el equipo las necesitaba.</p>
          <p>En mis proyectos personales proceso datos de Fórmula 1 con Python y PostgreSQL. También desarrollo sistemas de IA que responden preguntas a partir de documentos.</p>
        </div>
      </div>
    </section>
    <div id="habilidades" class="container section profile">
      <section class="timeline">
        <h2>Experiencia<span>.</span></h2>
        <article>
          <p>2021 — 2026</p>
          <h3>Walmart México</h3>
          <strong>Data Wrangler y Tech Lead</strong>
          <p>Migré procesos de Alteryx a Python y reduje de 3 horas a 20 minutos una tarea manual de datos. Con Dataiku, las consultas para órdenes de compra pasaron de 30 minutos a entre 3 y 5 minutos.</p>
        </article>
        <article>
          <p>2020 — 2021</p>
          <h3>Polimentes</h3>
          <strong>Desarrollador frontend</strong>
          <p>Desarrollé interfaces y componentes reutilizables con Angular y TypeScript e integré servicios REST.</p>
        </article>
      </section>
      <section id="herramientas" class="skills">
        <h2>Herramientas<span>.</span></h2>
        <div v-for="group in toolGroups" :key="group.name" :data-category="group.name">
          <h3><component :is="group.icon" :size="19" aria-hidden="true" />{{ group.name }}</h3>
          <ul>
            <li v-for="tool in group.tools" :key="tool">{{ tool }}</li>
          </ul>
        </div>
      </section>
    </div>
    <section id="contacto" class="contact">
      <div class="container section split">
        <div>
          <h2>Contacto<span>.</span></h2>
          <a class="email" href="mailto:zethalvarezh@hotmail.com">zethalvarezh@hotmail.com <ArrowUpRight :size="20" /></a>
          <div id="mapa">
            <CityMap />
            <a class="location" href="https://www.google.com/maps/search/?api=1&amp;query=Ciudad+de+Mexico" target="_blank" rel="noopener noreferrer">
              <MapPin :size="17" aria-hidden="true"/> Ciudad de México <ArrowUpRight :size="16" aria-hidden="true"/>
            </a>
          </div>
        </div>
        <ContactEmail />
      </div>
    </section>
  </main>
  <footer class="container">
    <p>© {{ new Date().getFullYear() }} Zeth Álvarez</p>
    <SocialLinks />
    <a href="#inicio">Volver arriba <ArrowUp :size="17" aria-hidden="true" /></a>
  </footer>
  <NexoWidget />
</template>
