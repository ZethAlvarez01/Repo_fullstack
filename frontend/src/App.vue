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
// import lumina from './assets/portfolio/lumina.webp'  // Lúmina está oculta (ver la lista de proyectos)
import rag from './assets/portfolio/rag.webp'
import pulse from './assets/portfolio/pulse.webp'
import lume from './assets/portfolio/lume.webp'
import f1 from './assets/portfolio/f1.webp'
import chat from './assets/portfolio/chat.webp'
import vpet from './assets/portfolio/vpet.webp'
import nube from './assets/portfolio/nube.svg'
import shadowRift from './assets/portfolio/shadow-rift.webp'

const categories = ['Todos', 'IA', 'Datos', 'Hardware', 'Web', 'Vibe Coding']
const selected = ref('Todos')
const projects = [
  {
    name: 'Shadow Rift', category: 'Vibe Coding', image: shadowRift, url: 'https://arena.zethalvarezh.com/',
    summary: 'Shooter 3D multijugador en el navegador',
    description: 'Elige un héroe y usa sus poderes en duelos o partidas de hasta seis jugadores. Puedes alternar entre primera y tercera persona.',
    goal: 'Crear con ayuda de IA un juego que se pueda compartir con un enlace y jugar desde PC o móvil.',
    tools: ['JavaScript', 'Three.js', 'WebSockets', 'Cloudflare Workers'],
  },
  {
    name: 'Cloude Zeth', category: 'Web', image: nube, url: 'https://nube.zethalvarezh.com/',
    summary: 'Nube personal y editor de código',
    description: 'Organiza archivos, explora carpetas dentro de un ZIP y edita código desde el navegador. La demo usa archivos de ejemplo y funciona sin iniciar sesión.',
    goal: 'Acceder a mis archivos desde el celular o la computadora y evitar sobrescribir cambios de otra sesión.',
    tools: ['Vue', 'FastAPI', 'JWT', 'MongoDB Atlas', 'Cloudflare R2'],
  },
  {
    name: 'Zeth IA', category: 'IA', image: chat, url: '/chat/',
    summary: 'Asistente de IA con Nemotron',
    description: 'Zeth IA ejecuta Nemotron localmente con Ollama y conecta el modelo al chat mediante Cloudflare Workers.',
    goal: 'Conservar el contexto de la conversación y mostrar cada respuesta mientras se genera.',
    tools: ['Nemotron', 'Ollama', 'Cloudflare Workers', 'Vue', 'TypeScript'],
  },
  {
    name: 'Asistente DataOps', category: 'IA', image: rag, url: '/rag/',
    summary: 'RAG sobre documentación, pedidos y ventas',
    description: 'Responde con la documentación de un equipo de DataOps y cita sus fuentes. Consulta pedidos por número y elige herramientas SQL de solo lectura para las ventas.',
    goal: 'Responder solo con información respaldada y decir cuando la documentación no lo cubre.',
    tools: ['Python', 'FastAPI', 'PostgreSQL', 'pgvector', 'Ollama', 'Cloudflare Workers'],
  },
  {
    name: 'F1 Race Tracker', category: 'Datos', image: f1, url: '/f1/',
    summary: 'Limpieza y tratamiento de datos de Fórmula 1',
    description: 'La aplicación sincroniza la telemetría GPS y excluye del cálculo del ritmo las vueltas sin tiempo válido o con paradas en boxes.',
    goal: 'Comparar el ritmo de cuatro pilotos e identificar cambios de posición en pista.',
    tools: ['Python', 'PostgreSQL', 'FastAPI', 'OpenF1', 'Canvas'],
  },
  {
    name: 'Digimon Alpha', category: 'Hardware', image: vpet, url: '/vpet/',
    summary: 'Integración de dispositivos V-Pet por USB',
    description: 'Un adaptador basado en Arduino conecta los V-Pet al navegador. Las fichas de Digimon se consultan en MongoDB.',
    goal: 'Conectar mascotas virtuales físicas con rivales digitales para disputar batallas desde la web.',
    tools: ['Arduino', 'WebUSB', 'MongoDB', 'FastAPI', 'Vue'],
  },
  {
    name: 'Lumé', category: 'Web', image: lume, url: '/lume.html',
    summary: 'Espejo virtual para el cuidado de la piel',
    description: 'El sitio convierte la cámara del dispositivo en un espejo interactivo cuando la persona autoriza su uso.',
    goal: 'Facilitar el seguimiento de una rutina de cuidado facial sin salir del navegador.',
    tools: ['Vue', 'JavaScript', 'MediaDevices API'],
  },
  {
    name: 'Pulse Events', category: 'Web', image: pulse, url: '/pulse/',
    summary: 'Agenda de eventos deportivos en CDMX',
    description: 'El sitio de una productora deportiva reúne experiencias anteriores, próximos eventos y su proceso de organización.',
    goal: 'Ayudar a los participantes a elegir un evento y a las marcas a planear el suyo.',
    tools: ['Vue', 'TypeScript', 'CSS'],
  },
  // Lúmina, oculta para dejar lugar al Asistente DataOps. Para mostrarla de nuevo, descomenta
  // este bloque y el import de su imagen. La página sigue publicada en /lumina.html.
  // {
  //   name: 'Lúmina', category: 'Web', image: lumina, url: '/lumina.html',
  //   summary: 'Portafolio interactivo de un estudio creativo',
  //   description: 'El estudio presenta su trabajo de identidad visual y diseño digital con animaciones que acompañan el desplazamiento.',
  //   goal: 'Mostrar el estilo del estudio y facilitar el contacto con clientes potenciales.',
  //   tools: ['Vue', 'JavaScript', 'CSS', 'Intersection Observer'],
  // },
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
