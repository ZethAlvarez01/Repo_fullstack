<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { ArrowLeft, ArrowUp, CodeXml, Database, FileText, Mail, MessageCircle, PanelLeft, Sparkles, SquarePen, X } from '@lucide/vue'

// Zeth IA responde desde un Worker de Cloudflare que habla con Ollama en la compu de Zeth,
// o con un modelo de Cloudflare Workers AI cuando la compu está apagada.
const API = '/api/nexo'
const SLOW_HINT_MS = 4000
const props = withDefaults(defineProps<{ floating?: boolean; visible?: boolean }>(), { visible: true })
const emit = defineEmits<{ close: [] }>()

type Pair = { user: string; reply: string; pending?: boolean; error?: boolean }
type ReplyPart = { text: string; href?: string; external?: boolean }

// Convierte las URLs y correos de una respuesta en enlaces, sin usar v-html.
// El signo final de puntuación (".", ",", ")"…) no se incluye en la liga.
const LINK = /https?:\/\/[^\s<>"'()]*[^\s<>"'().,;:!?¿¡]|[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g
function linkify(text: string): ReplyPart[] {
  const parts: ReplyPart[] = []
  let last = 0
  for (const match of text.matchAll(LINK)) {
    const url = match[0]
    if (match.index > last) parts.push({ text: text.slice(last, match.index) })
    const isEmail = !url.startsWith('http')
    parts.push({ text: url, href: isEmail ? `mailto:${url}` : url, external: !isEmail })
    last = match.index + url.length
  }
  if (last < text.length) parts.push({ text: text.slice(last) })
  return parts
}
type Thread = { id: number; title: string; messages: Pair[] }
const examples = props.floating ? [
  { label: '¿Cómo contacto a Zeth?', icon: Mail },
  { label: '¿Me compartes el CV de Zeth?', icon: FileText },
  { label: 'Ayúdame a plantear un proyecto', icon: Sparkles },
] : [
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
const sidebar = ref(!props.floating && window.matchMedia('(min-width: 801px)').matches)
const online = ref<boolean>() // undefined mientras se revisa
const source = ref<'local' | 'cloud'>() // dónde corre el modelo ahora mismo
const busy = ref(false)
const slow = ref(false)
let replyWhileHidden = false

const statusLabel = computed(() =>
  online.value === undefined ? 'Conectando…'
    : !online.value ? 'Dormido'
    : source.value === 'cloud' ? 'En la nube' : 'En línea')
const statusTitle = computed(() =>
  source.value === 'cloud' ? 'La computadora de Zeth está apagada; Zeth IA responde desde la nube de Cloudflare.'
    : online.value ? 'Zeth IA corre en la computadora de Zeth.' : undefined)

function readSource(value: unknown) {
  if (value === 'local' || value === 'cloud') source.value = value
}

watch(() => props.visible, (visible, _, onCleanup) => {
  if (!visible) {
    sidebar.value = false
    return
  }
  const controller = new AbortController()
  onCleanup(() => controller.abort())
  if (!busy.value) checkStatus(controller.signal)
  if (!props.floating) return
  // beforetoggle ocurre antes de que el navegador muestre y mida el panel.
  const frame = requestAnimationFrame(() => {
    if (replyWhileHidden && log.value) log.value.scrollTop = log.value.scrollHeight
    replyWhileHidden = false
    if (window.matchMedia('(pointer: fine)').matches) input.value?.focus({ preventScroll: true })
  })
  onCleanup(() => cancelAnimationFrame(frame))
}, { immediate: true })

async function checkStatus(signal: AbortSignal) {
  try {
    const res = await fetch(`${API}/status`, { signal })
    const data = res.ok ? await res.json() : {}
    if (!signal.aborted && !busy.value) {
      online.value = data.online === true
      readSource(data.source)
    }
  } catch {
    if (!signal.aborted && !busy.value) online.value = false
  }
}

function select(id?: number) {
  if (props.floating) threads.value = []
  currentId.value = id
  draft.value = ''
  if (props.floating || window.matchMedia('(max-width: 800px)').matches) sidebar.value = false
  focusComposer()
}

async function focusComposer() {
  await nextTick()
  if (log.value) log.value.scrollTop = log.value.scrollHeight
  input.value?.focus()
}

// Baja el chat mientras llega el texto, salvo que la persona haya subido a leer.
async function followReply() {
  if (!props.visible) {
    replyWhileHidden = true
    return
  }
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
      pair.reply = data.error ?? 'Zeth IA no pudo responder. Inténtalo de nuevo.'
      pair.error = true
      return
    }

    online.value = true
    readSource(res.headers.get('X-Nexo-Source'))
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      pair.reply += value
      if (current.value === thread) followReply()
    }
    if (!pair.reply.trim()) {
      pair.reply = 'Zeth IA no respondió nada. Inténtalo de nuevo.'
      pair.error = true
    }
  } catch {
    pair.reply = pair.reply
      ? `${pair.reply}\n\n[Se cortó la conexión con Zeth IA.]`
      : 'Se perdió la conexión con Zeth IA. Inténtalo de nuevo.'
    pair.error = true
  } finally {
    clearTimeout(slowTimer)
    pair.pending = false
    busy.value = false
    if (current.value === thread) followReply()
  }
}

function onEscape(event: KeyboardEvent) {
  if (!sidebar.value) return
  event.preventDefault()
  sidebar.value = false
  input.value?.focus()
}

function onEnter(event: KeyboardEvent) {
  if (event.shiftKey || event.isComposing) return
  event.preventDefault()
  send(draft.value)
}
</script>

<template>
  <div class="chat-layout" :class="{ floating }" @keydown.esc="onEscape">
    <button v-if="sidebar" class="shade" aria-label="Cerrar historial" @click="sidebar = false"></button>
    <aside v-if="sidebar" id="history">
      <div class="aside-heading">
        <strong><img src="/nexo.svg" alt="" width="29" height="29"> Zeth IA</strong>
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
      <a v-if="!floating" href="/#proyectos"><ArrowLeft :size="18" /> Volver al portafolio</a>
    </aside>
    <div class="chat-main" :role="floating ? undefined : 'main'">
      <header>
        <button v-if="!floating" aria-label="Mostrar u ocultar historial" :aria-expanded="sidebar" @click="sidebar = !sidebar"><PanelLeft :size="20"/></button>
        Zeth IA <span class="status" :data-online="online" :data-source="online ? source : undefined" :title="statusTitle" role="status">{{ statusLabel }}</span>
        <button v-if="!floating || (current && !busy)" class="start" aria-label="Nuevo chat" title="Nuevo chat" @click="select()"><SquarePen :size="20" /></button>
        <button v-if="floating" class="close" aria-label="Cerrar Zeth IA" title="Cerrar Zeth IA" @click="emit('close')"><X :size="21" /></button>
      </header>
      <div v-if="current" ref="log" class="log" role="log" aria-label="Mensajes" :aria-busy="busy">
        <div class="conversation">
          <div v-for="(pair, i) in current.messages" :key="i">
            <p class="question">{{ pair.user }}</p>
            <div class="answer">
              <span v-if="floating" class="nexo-mark" role="img" aria-label="Zeth IA"></span>
              <img v-else src="/nexo.svg" alt="Zeth IA" width="28" height="28">
              <p v-if="pair.pending && !pair.reply" class="thinking">
                {{ slow ? 'Despertando a Zeth IA… la primera respuesta puede tardar unos segundos.' : 'Pensando…' }}
              </p>
              <p v-else :class="{ error: pair.error }"><template v-for="(part, j) in linkify(pair.reply)" :key="j"><a v-if="part.href" class="reply-link" :href="part.href" :target="part.external ? '_blank' : undefined" :rel="part.external ? 'noopener noreferrer' : undefined">{{ part.text }}</a><template v-else>{{ part.text }}</template></template></p>
            </div>
          </div>
        </div>
      </div>
      <div class="composer" :class="{ welcome: !current }">
        <template v-if="!current">
          <span v-if="floating" class="nexo-mark" aria-hidden="true"></span>
          <img v-else src="/nexo.svg" alt="" width="64" height="64">
          <component :is="floating ? 'h2' : 'h1'" class="welcome-title">¿En qué te puedo ayudar?</component>
          <p v-if="online === false" class="asleep">
            Zeth IA está dormida 😴 La computadora donde vive está apagada, así que quizá no responda.
          </p>
        </template>
        <form @submit.prevent="send(draft)">
          <textarea ref="input" v-model="draft" rows="1" maxlength="4000" aria-label="Mensaje para Zeth IA" placeholder="Escribe un mensaje…" @keydown.enter="onEnter"></textarea>
          <button type="submit" aria-label="Enviar mensaje" :disabled="!draft.trim() || busy"><ArrowUp :size="22" /></button>
        </form>
        <div v-if="!current" class="examples">
          <button v-for="example in examples" :key="example.label" @click="send(example.label)">
            <component :is="example.icon" :size="17" />{{ example.label }}
          </button>
        </div>
      </div>
      <p v-if="floating" class="chat-note">
        <a href="#contacto" @click="emit('close')">Escríbele directamente a Zeth</a><br>
        Zeth IA puede equivocarse. El chat se borra al recargar.
      </p>
      <p v-else-if="source === 'cloud'" class="chat-note">Zeth IA es un modelo de IA y puede equivocarse. La computadora de Zeth está apagada, así que ahora responde desde la nube. Los chats se borran al recargar.</p>
      <p v-else class="chat-note">Zeth IA es un modelo de IA que corre en la computadora de Zeth y puede equivocarse. Los chats se borran al recargar.</p>
    </div>
  </div>
</template>

<style scoped src="./chat.css"></style>
