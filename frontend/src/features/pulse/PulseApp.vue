<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

const asset = (file: string) => `/projects/pulse/assets/${file}`
const photos = {
  raceNight: asset('race-night-CXqWR_Cb.png'),
  sprinter: asset('sprinter-CQ-FUL2U.png'),
  cyclist: asset('cyclist-DSVLwyPp.png'),
  cyclingEvent: asset('cycling-event-C0vF_DhK.png'),
  footballEvent: asset('football-event-Cl5C6qJp.png'),
  relayTeam: asset('relay-team-Ct-j4KDi.png'),
}

// El titular corre una vez por sus cuatro verbos al cargar y se detiene en el primero.
const words = ['corremos.', 'saltamos.', 'vibramos.', 'ganamos.']
const wordIndex = ref(0)
const wordTimers: number[] = []

const disciplines = [
  {
    id: 'running',
    name: 'Running',
    text: 'Rutas urbanas, carreras nocturnas y experiencias donde cada kilómetro cuenta una historia.',
    edition: 'Night Pulse 10K',
    where: 'CDMX, septiembre 2025',
    photo: photos.raceNight,
    alt: 'Carrera urbana nocturna',
  },
  {
    id: 'ciclismo',
    name: 'Ciclismo',
    text: 'Rodadas, fondos y circuitos pensados para que la velocidad se sienta dentro y fuera del recorrido.',
    edition: 'Ruta Altura',
    where: 'Sierra Central, noviembre 2025',
    photo: photos.cyclingEvent,
    alt: 'Rodada ciclista en una ruta de montaña',
  },
  {
    id: 'torneos',
    name: 'Torneos',
    text: 'Competencias con identidad propia, operación precisa y una atmósfera que crece hasta la final.',
    edition: 'Copa Bajo Luces',
    where: 'Querétaro, diciembre 2025',
    photo: photos.footballEvent,
    alt: 'Torneo de futbol urbano nocturno',
  },
]

const upcoming = [
  { day: '18', month: 'oct 2026', sport: 'Running en CDMX', name: 'Pulse City Run', distance: '5K, 10K y 21K' },
  { day: '08', month: 'nov 2026', sport: 'Ciclismo en Valle de Bravo', name: 'Ride the Heights', distance: '80 km y 140 km' },
  { day: '05', month: 'dic 2026', sport: 'Futbol en Guadalajara', name: 'Night League', distance: '16 equipos, 1 noche' },
]

const method = [
  { name: 'Trazar', text: 'Concepto, ruta, calendario y una identidad que haga reconocible el evento desde el primer vistazo.' },
  { name: 'Activar', text: 'Comunidad, comunicación e inscripciones puestas en marcha con una estrategia clara.' },
  { name: 'Producir', text: 'Logística, montaje, seguridad, cronometraje y cada detalle coordinado en tiempo real.' },
  { name: 'Celebrar', text: 'Una llegada que se recuerda, contenido que permanece y resultados que impulsan la siguiente edición.' },
]

// Un latido por tiempo: la línea cruza las cuatro filas y cada pico cae en un sitio distinto.
function beatPath(index: number) {
  const x = 140 + index * 240
  return `M0 30 H${x - 30} L${x - 14} 30 L${x} 4 L${x + 18} 56 L${x + 32} 30 H1000`
}

const tickerWords = ['Maratones', 'Torneos', 'Ciclismo', 'Experiencias de marca']

// Cinta en movimiento: se detiene fuera de pantalla, con el cursor o el foco encima, y con su botón.
const ticker = ref<HTMLElement | null>(null)
const tickerHeld = ref(false)
const tickerSeen = ref(false)
const tickerHover = ref(false)
let tickerWatcher: IntersectionObserver | undefined
let revealWatcher: IntersectionObserver | undefined
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')

onMounted(() => {
  tickerHeld.value = reduceMotion.matches
  if (!reduceMotion.matches) {
    words.slice(1).concat(words[0]).forEach((_, step) => {
      wordTimers.push(window.setTimeout(() => { wordIndex.value = (step + 1) % words.length }, 1300 + step * 1050))
    })
  }

  tickerWatcher = new IntersectionObserver(([entry]) => { tickerSeen.value = entry.isIntersecting })
  if (ticker.value) tickerWatcher.observe(ticker.value)

  // Sin animaciones ligadas al scroll, las piezas entran una vez al verse.
  if (!CSS.supports('animation-timeline: view()') && !reduceMotion.matches) {
    document.documentElement.classList.add('reveal-once')
    revealWatcher = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-seen')
        revealWatcher?.unobserve(entry.target)
      }
    }), { rootMargin: '0px 0px -12% 0px' })
    document.querySelectorAll('[data-reveal]').forEach((el) => revealWatcher?.observe(el))
  }
})

onBeforeUnmount(() => {
  wordTimers.forEach((timer) => clearTimeout(timer))
  tickerWatcher?.disconnect()
  revealWatcher?.disconnect()
})
</script>

<template>
  <a class="skip" href="#agenda">Saltar a la agenda</a>
  <div class="spine" aria-hidden="true" />

  <header class="bar">
    <a class="bar__logo wordmark" href="#inicio" aria-label="Pulse Events, ir al inicio">PULSE<span>/</span>EVENTS</a>
    <a class="pill pill--small" href="#contacto">Cuéntanos tu reto</a>
  </header>

  <main>
    <section id="inicio" class="hero">
      <div class="hero__media">
        <img class="hero__photo" :src="photos.raceNight" alt="Salida de una carrera nocturna en la ciudad" width="1983" height="793" fetchpriority="high">
      </div>
      <div class="hero__shade" />
      <div class="hero__runner-track" aria-hidden="true">
        <img class="hero__runner" :src="photos.sprinter" alt="" width="1536" height="1024">
      </div>
      <div class="hero__content">
        <h1 class="hero__title" :aria-label="`Hacemos que ${words[0]}`">
          <span class="hero__lead" aria-hidden="true">Hacemos que</span>
          <span class="hero__mask" aria-hidden="true">
            <Transition name="word" mode="out-in">
              <span :key="wordIndex" class="hero__word">{{ words[wordIndex] }}</span>
            </Transition>
          </span>
        </h1>
        <p class="hero__line">Productora de eventos deportivos en CDMX.</p>
        <div class="hero__actions">
          <a class="pill" href="#agenda">
            Ver próximas salidas
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14" /><path d="m19 12-7 7-7-7" /></svg>
          </a>
          <a class="text-link" href="#experiencias">Descubre el recorrido</a>
        </div>
      </div>
    </section>

    <div
      ref="ticker"
      class="ticker"
      :class="{ 'is-running': tickerSeen && !tickerHover && !tickerHeld }"
      @pointerenter="tickerHover = true"
      @pointerleave="tickerHover = false"
      @focusin="tickerHover = true"
      @focusout="tickerHover = false"
    >
      <div class="ticker__lane ticker__lane--lime" aria-hidden="true">
        <div class="ticker__track">
          <template v-for="round in 4" :key="`a${round}`">
            <span v-for="word in tickerWords" :key="`a${round}${word}`">{{ word }}<i>●</i></span>
          </template>
        </div>
      </div>
      <div class="ticker__lane ticker__lane--dark" aria-hidden="true">
        <div class="ticker__track ticker__track--reverse">
          <template v-for="round in 4" :key="`b${round}`">
            <span v-for="word in tickerWords" :key="`b${round}${word}`">{{ word }}<i>●</i></span>
          </template>
        </div>
      </div>
      <button class="ticker__toggle" type="button" :aria-pressed="tickerHeld" @click="tickerHeld = !tickerHeld">
        {{ tickerHeld ? 'Reanudar cinta' : 'Pausar cinta' }}
      </button>
    </div>

    <section class="intro">
      <h2 class="intro__head">
        <span class="intro__line"><span data-reveal style="--i: 0">No</span> <span data-reveal style="--i: 1">organizamos</span> <span data-reveal style="--i: 2">eventos.</span></span>
        <span class="intro__line"><span data-reveal style="--i: 3">Creamos</span> <span data-reveal style="--i: 4">impulso.</span></span>
      </h2>
      <p class="intro__copy" data-reveal style="--i: 5">Diseñamos experiencias deportivas que convierten calles, estadios y comunidades en una sola corriente de energía.</p>
    </section>

    <section id="experiencias" class="chapter">
      <div class="chapter__pin">
        <h2 class="chapter__title">La ciudad se convierte en cancha.</h2>
        <article v-for="(discipline, index) in disciplines" :key="discipline.id" class="panel" :class="`panel--${index + 1}`">
          <img class="panel__photo" :src="discipline.photo" :alt="discipline.alt" loading="lazy" width="1774" height="887">
          <div class="panel__scrim" />
          <div class="panel__copy">
            <h3 class="panel__name">{{ discipline.name }}</h3>
            <p class="panel__text">{{ discipline.text }}</p>
            <p class="panel__edition"><strong>{{ discipline.edition }}</strong>, {{ discipline.where }}</p>
          </div>
        </article>
      </div>
      <p class="chapter__note">Ediciones 2025, proyectos conceptuales.</p>
    </section>

    <section class="speed">
      <div class="speed__lines" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
      <h2 class="speed__title">
        <span class="speed__word speed__word--a">Todo</span>
        <span class="speed__word speed__word--b">en</span>
        <span class="speed__word speed__word--c">movimiento</span>
      </h2>
      <img class="speed__cyclist" :src="photos.cyclist" alt="Ciclista tomando una curva a gran velocidad" loading="lazy" width="1536" height="1024">
      <p class="speed__line" data-reveal>De la idea a la meta.</p>
    </section>

    <section id="agenda" class="agenda">
      <div class="agenda__head">
        <h2 data-reveal>Lo que viene rápido.</h2>
        <p data-reveal style="--i: 1">Calendario demostrativo 2026.</p>
      </div>
      <ul class="agenda__list">
        <li v-for="(event, index) in upcoming" :key="event.name" data-reveal :style="{ '--i': index }">
          <a class="race" :href="`mailto:hola@pulse.events?subject=${encodeURIComponent(event.name)}`">
            <time class="race__date"><b>{{ event.day }}</b><span>{{ event.month }}</span></time>
            <span class="race__body">
              <span class="race__sport">{{ event.sport }}</span>
              <span class="race__name">{{ event.name }}</span>
            </span>
            <span class="race__distance">{{ event.distance }}</span>
            <svg class="race__icon" viewBox="0 0 24 24" width="32" height="32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7" /><path d="M8 7h9v9" /></svg>
          </a>
        </li>
      </ul>
    </section>

    <section id="metodo" class="method">
      <h2 class="method__title">Cuatro tiempos.<br>Un solo latido.</h2>
      <ul class="method__list">
        <li v-for="(step, index) in method" :key="step.name" class="beat" data-reveal :style="{ '--i': index }">
          <svg class="beat__pulse" viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true">
            <path pathLength="1" :d="beatPath(index)" />
          </svg>
          <h3 class="beat__name">{{ step.name }}</h3>
          <p class="beat__text">{{ step.text }}</p>
        </li>
      </ul>
    </section>

    <section id="contacto" class="finish">
      <div class="finish__copy">
        <h2 class="finish__title">¿Listos para mover a todos?</h2>
        <a class="finish__mail" href="mailto:hola@pulse.events">hola@pulse.events</a>
        <a class="pill pill--ink" href="mailto:hola@pulse.events">Cuéntanos tu reto</a>
      </div>
      <img class="finish__team" :src="photos.relayTeam" alt="Equipo de relevos celebrando al cruzar la meta" loading="lazy" width="1211" height="1299">
    </section>
  </main>

  <footer class="foot">
    <span class="foot__mark wordmark">PULSE<span>/</span>EVENTS</span>
    <span>© 2026. Estrategia, producción y experiencia.</span>
    <a class="text-link" href="#inicio">Volver arriba</a>
  </footer>
</template>
