<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue'
import { ArrowLeft, ArrowUp, CodeXml, Database, MessageCircle, PanelLeft, Sparkles, SquarePen, X } from '@lucide/vue'

// Nexo responde desde un Worker de Cloudflare que habla con Ollama en la compu de Zeth.
const API = '/api/nexo'
const SLOW_HINT_MS = 4000

type Pair = { user: string; reply: string; pending?: boolean; error?: boolean }
type Thread = { id: number; title: string; messages: Pair[] }
const examples = [
  { label: 'Explícame qué es ETL', icon: Database },
  { label: 'Dame una idea para una web', icon: Sparkles },
  { label: '¿Cómo funciona Vue?', icon: CodeXml },
]
const threads = ref<Thread[]>([])
const currentId = ref<number>()
const current = computed(() => threads.value.find(t => t.id === currentId.value))
const draft = ref('')
const input = ref<HTMLTextAreaElement>()
const log = ref<HTMLElement>()
const sidebar = ref(window.matchMedia('(min-width: 801px)').matches)
const online = ref<boolean>() // undefined mientras se revisa
const busy = ref(false)
const slow = ref(false)

const statusLabel = computed(() =>
  online.value === undefined ? 'Conectando…' : online.value ? 'En línea' : 'Dormido')

onMounted(checkStatus)

async function checkStatus() {
  try {
    const res = await fetch(`${API}/status`)
    online.value = res.ok && (await res.json()).online === true
  } catch {
    online.value = false
  }
}

function select(id?: number) {
  currentId.value = id
  draft.value = ''
  if (window.matchMedia('(max-width: 800px)').matches) sidebar.value = false
  focusComposer()
}

async function focusComposer() {
  await nextTick()
  if (log.value) log.value.scrollTop = log.value.scrollHeight
  input.value?.focus()
}

// Baja el chat mientras llega el texto, salvo que la persona haya subido a leer.
async function followReply() {
  const el = log.value
  if (!el) return
  const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120
  await nextTick()
  if (nearBottom) el.scrollTop = el.scrollHeight
}

async function send(text: string) {
  const user = text.trim()
  if (!user || busy.value) return
  if (!current.value) {
    currentId.value = threads.value.length + 1
    threads.value.unshift({ id: currentId.value, title: user, messages: [] })
  }
  const thread = current.value!

  // El historial que ve el modelo: solo las respuestas completas, sin errores.
  const messages = thread.messages
    .filter(p => !p.error && !p.pending)
    .flatMap(p => [{ role: 'user', content: p.user }, { role: 'assistant', content: p.reply }])
  messages.push({ role: 'user', content: user })

  thread.messages.push({ user, reply: '', pending: true })
  const pair = thread.messages[thread.messages.length - 1]! // la versión reactiva
  draft.value = ''
  busy.value = true
  slow.value = false
  const slowTimer = setTimeout(() => (slow.value = true), SLOW_HINT_MS)
  focusComposer()

  try {
    const res = await fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages }),
    })

    if (!res.ok || !res.body) {
      const data = await res.json().catch(() => ({}))
      if (data.sleeping) online.value = false
      pair.reply = data.error ?? 'Nexo no pudo responder. Inténtalo de nuevo.'
      pair.error = true
      return
    }

    online.value = true
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      pair.reply += value
      followReply()
    }
    if (!pair.reply.trim()) {
      pair.reply = 'Nexo no respondió nada. Inténtalo de nuevo.'
      pair.error = true
    }
  } catch {
    pair.reply = pair.reply
      ? `${pair.reply}\n\n[Se cortó la conexión con Nexo.]`
      : 'Se perdió la conexión con Nexo. Inténtalo de nuevo.'
    pair.error = true
  } finally {
    clearTimeout(slowTimer)
    pair.pending = false
    busy.value = false
    focusComposer()
  }
}

function onEnter(event: KeyboardEvent) {
  if (event.shiftKey || event.isComposing) return
  event.preventDefault()
  send(draft.value)
}
</script>

<template>
  <div class="chat-layout" @keydown.esc="sidebar = false">
    <button v-if="sidebar" class="shade" aria-label="Cerrar historial" @click="sidebar = false"></button>
    <aside v-if="sidebar" id="history">
      <div class="aside-heading">
        <strong><img src="/nexo.svg" alt="" width="29" height="29"> Nexo</strong>
        <button aria-label="Ocultar historial" @click="sidebar = false"><X :size="19" /></button>
      </div>
      <button class="new-chat" @click="select()"><SquarePen :size="18" /> Nuevo chat</button>
      <p class="label">Recientes</p>
      <div class="threads">
        <p v-if="!threads.length">Aquí aparecerán los chats de esta sesión.</p>
        <button v-for="thread in threads" :key="thread.id" :aria-current="thread.id === currentId" @click="select(thread.id)">
          <MessageCircle :size="16" /> <span>{{ thread.title }}</span>
        </button>
      </div>
      <a href="/#proyectos"><ArrowLeft :size="18" /> Volver al portafolio</a>
    </aside>
    <main>
      <header>
        <button aria-label="Mostrar u ocultar historial" :aria-expanded="sidebar" @click="sidebar = !sidebar"><PanelLeft :size="20"/></button>
        Nexo <span class="status" :data-online="online" role="status">{{ statusLabel }}</span>
        <button class="start" aria-label="Nuevo chat" title="Nuevo chat" @click="select()"><SquarePen :size="20" /></button>
      </header>
      <div v-if="current" ref="log" class="log" role="log" aria-label="Mensajes" :aria-busy="busy">
        <div class="conversation">
          <div v-for="(pair, i) in current.messages" :key="i">
            <p class="question">{{ pair.user }}</p>
            <div class="answer">
              <img src="/nexo.svg" alt="Nexo" width="28" height="28">
              <p v-if="pair.pending && !pair.reply" class="thinking">
                {{ slow ? 'Despertando a Nexo… la primera respuesta puede tardar unos segundos.' : 'Pensando…' }}
              </p>
              <p v-else :class="{ error: pair.error }">{{ pair.reply }}</p>
            </div>
          </div>
        </div>
      </div>
      <div class="composer" :class="{ welcome: !current }">
        <template v-if="!current">
          <img src="/nexo.svg" alt="" width="64" height="64">
          <h1>¿En qué te puedo ayudar?</h1>
          <p v-if="online === false" class="asleep">
            Nexo está dormido 😴 La computadora donde vive está apagada, así que quizá no responda.
          </p>
        </template>
        <form @submit.prevent="send(draft)">
          <textarea ref="input" v-model="draft" rows="1" maxlength="4000" aria-label="Mensaje para Nexo" placeholder="Escribe un mensaje…" @keydown.enter="onEnter"></textarea>
          <button type="submit" aria-label="Enviar mensaje" :disabled="!draft.trim() || busy"><ArrowUp :size="22" /></button>
        </form>
        <div v-if="!current" class="examples">
          <button v-for="example in examples" :key="example.label" @click="send(example.label)">
            <component :is="example.icon" :size="17" />{{ example.label }}
          </button>
        </div>
      </div>
      <footer>Nexo es un modelo de IA que corre en la computadora de Zeth y puede equivocarse. Los chats se borran al recargar.</footer>
    </main>
  </div>
</template>
