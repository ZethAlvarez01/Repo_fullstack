<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { ArrowLeft } from '@lucide/vue'

// El RAG corre en la compu de Zeth (FastAPI + PostgreSQL/pgvector + Ollama). Un Worker de
// Cloudflare lo publica en /api/rag a través del mismo túnel que usa Zeth IA.
const API = '/api/rag'
const MAX_QUESTION = 1000
const HISTORY_SENT = 6 // la API no guarda estado: se le mandan los últimos mensajes
const SLOW_HINT_MS = 6000

type Message = {
  role: 'user' | 'bot'
  text: string
  sources?: string[]
  meta?: string
  error?: boolean
}

const suggestions = [
  '¿Qué hago si PostgreSQL rechaza conexiones?',
  '¿Cuándo se escala un incidente crítico?',
  '¿Cuál es el estado del pedido 1003 y qué se debe hacer?',
  '¿Bajaron las ventas de marzo respecto a febrero? ¿Qué debo hacer?',
  '¿Cuál fue el producto más vendido en el primer trimestre de 2026?',
]

const messages = ref<Message[]>([])
const history: { role: 'user' | 'assistant'; content: string }[] = []
const draft = ref('')
const busy = ref(false)
const slow = ref(false)
const online = ref<boolean>() // undefined mientras se revisa
const log = ref<HTMLElement>()
const input = ref<HTMLTextAreaElement>()

const statusLabel = computed(() =>
  online.value === undefined ? 'Conectando' : online.value ? 'En línea' : 'Dormido')
const statusState = computed(() =>
  online.value === undefined ? undefined : online.value ? 'ok' : 'down')

onMounted(async () => {
  if (window.matchMedia('(pointer: fine)').matches) input.value?.focus()
  try {
    const res = await fetch(`${API}/status`)
    const data = res.ok ? await res.json() : {}
    online.value = data.online === true
  } catch {
    online.value = false
  }
})

// Convierte **negritas** del modelo en partes, sin usar v-html.
function parts(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g)
    .filter(Boolean)
    .map(part => part.length > 4 && part.startsWith('**') && part.endsWith('**')
      ? { text: part.slice(2, -2), strong: true }
      : { text: part, strong: false })
}

async function scrollToBottom() {
  await nextTick()
  if (log.value) log.value.scrollTop = log.value.scrollHeight
}

function autoResize() {
  const el = input.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${Math.min(el.scrollHeight, 160)}px`
}

async function ask(text: string) {
  const question = text.trim()
  if (!question || busy.value) return

  messages.value.push({ role: 'user', text: question })
  draft.value = ''
  await nextTick()
  autoResize()
  busy.value = true
  slow.value = false
  const slowTimer = setTimeout(() => (slow.value = true), SLOW_HINT_MS)
  scrollToBottom()
  const started = performance.now()

  try {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, history: history.slice(-HISTORY_SENT) }),
    })
    const data = await res.json().catch(() => ({}))

    if (!res.ok || typeof data.answer !== 'string') {
      if (data.sleeping) online.value = false
      messages.value.push({ role: 'bot', text: data.error ?? 'No se pudo procesar la pregunta. Inténtalo de nuevo.', error: true })
      return
    }

    online.value = true
    const seconds = ((performance.now() - started) / 1000).toFixed(1)
    messages.value.push({ role: 'bot', text: data.answer, sources: data.sources ?? [], meta: `${seconds} s` })
    history.push({ role: 'user', content: question }, { role: 'assistant', content: data.answer })
  } catch {
    messages.value.push({ role: 'bot', text: 'Se perdió la conexión. Revisa tu internet e inténtalo de nuevo.', error: true })
  } finally {
    clearTimeout(slowTimer)
    busy.value = false
    scrollToBottom()
    if (window.matchMedia('(pointer: fine)').matches) input.value?.focus()
  }
}

function onEnter(event: KeyboardEvent) {
  if (event.shiftKey || event.isComposing) return
  event.preventDefault()
  ask(draft.value)
}
</script>

<template>
  <div class="app">
    <header class="topbar">
      <a class="back" href="/#proyectos" aria-label="Volver al portafolio"><ArrowLeft :size="18" aria-hidden="true" /><span>Portafolio</span></a>
      <span class="wordmark">Asistente DataOps</span>
      <span class="status" :data-state="statusState" role="status">{{ statusLabel }}</span>
    </header>

    <main ref="log" class="messages" aria-live="polite" :aria-busy="busy">
      <section v-if="!messages.length" class="welcome" aria-labelledby="welcome-title">
        <h1 id="welcome-title">Pregunta a la documentación</h1>
        <p>PostgreSQL, incidentes, pipelines ETL, pedidos y ventas. Cada respuesta cita su fuente.</p>
        <p class="demo">Es una demo: la documentación, los pedidos y las ventas pertenecen a un equipo de DataOps ficticio.</p>
        <p v-if="online === false" class="asleep">
          El asistente está dormido 😴 La computadora donde corre está apagada, así que por ahora no podrá responder.
        </p>
        <ul class="suggestions">
          <li v-for="s in suggestions" :key="s"><button type="button" :disabled="busy" @click="ask(s)">{{ s }}</button></li>
        </ul>
      </section>

      <div v-for="(m, i) in messages" :key="i" class="msg" :class="[m.role, { error: m.error }]">
        <div v-if="m.role === 'bot'" class="avatar" aria-hidden="true">D</div>
        <div class="msg-body">
          <div class="bubble"><template v-for="(p, j) in parts(m.text)" :key="j"><strong v-if="p.strong">{{ p.text }}</strong><template v-else>{{ p.text }}</template></template></div>
          <div v-if="m.sources?.length || m.meta" class="sources">
            <template v-if="m.sources?.length">Fuentes <span v-for="s in m.sources" :key="s" class="source">{{ s }}</span></template>
            <span v-if="m.meta" class="meta">{{ m.meta }}</span>
          </div>
        </div>
      </div>

      <div v-if="busy" class="msg bot typing">
        <div class="avatar" aria-hidden="true">D</div>
        <div class="msg-body">
          <div class="bubble">
            {{ slow ? 'Despertando el modelo, la primera respuesta tarda un poco' : 'Buscando en la documentación' }}
            <span class="dots" aria-hidden="true"><span></span><span></span><span></span></span>
          </div>
        </div>
      </div>
    </main>

    <form class="composer" @submit.prevent="ask(draft)">
      <div class="composer-row">
        <textarea ref="input" v-model="draft" rows="1" :maxlength="MAX_QUESTION" placeholder="Escribe tu pregunta"
          aria-label="Pregunta" autocomplete="off" :disabled="busy" @input="autoResize" @keydown.enter="onEnter"></textarea>
        <button class="send" type="submit" :disabled="busy || !draft.trim()" :aria-busy="busy">Preguntar</button>
      </div>
      <p class="hint">
        Corre en la computadora de Zeth: EmbeddingGemma y PostgreSQL + pgvector para buscar, Nemotron para responder.
        Puede equivocarse.
      </p>
    </form>
  </div>
</template>
