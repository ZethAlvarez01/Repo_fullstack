<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { ArrowLeft, ArrowUp, CodeXml, Database, MessageCircle, PanelLeft, Sparkles, SquarePen, X } from '@lucide/vue'

type Thread = { id: number; title: string; messages: { user: string; reply: string }[] }
const examples = [
  { label: 'Explícame qué es ETL', icon: Database, topic: /\betl\b|datos/i,
    reply: 'ETL significa extraer, transformar y cargar datos. Por ejemplo, puedes descargar los tiempos de una carrera, convertirlos todos a segundos y guardarlos en una tabla para comparar las vueltas de cada piloto.' },
  { label: 'Dame una idea para una web', icon: Sparkles, topic: /idea|proyecto|web/i,
    reply: 'Crea una guía de cafeterías de la CDMX para trabajar. Puedes empezar con un mapa y tres filtros que te ayuden a decidir dónde ir según el ruido, la disponibilidad de enchufes y la calidad del wifi.' },
  { label: '¿Cómo funciona Vue?', icon: CodeXml, topic: /vue|c[oó]digo/i,
    reply: 'Vue divide una interfaz en componentes. Cada uno puede guardar datos reactivos. Por ejemplo, cuando escribes aquí, Vue detecta el cambio en el mensaje y activa el botón de envío en cuanto hay texto.' },
]
const threads = ref<Thread[]>([])
const currentId = ref<number>()
const current = computed(() => threads.value.find(t => t.id === currentId.value))
const draft = ref('')
const input = ref<HTMLTextAreaElement>()
const log = ref<HTMLElement>()
const sidebar = ref(window.matchMedia('(min-width: 801px)').matches)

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

function send(text: string) {
  const user = text.trim()
  if (!user) return
  const reply = examples.find(e => e.topic.test(user))?.reply ??
    'Esta demo usa respuestas de ejemplo. Puedo explicarte qué es ETL, sugerirte una idea para una web o contarte cómo funciona Vue.'
  if (!current.value) {
    currentId.value = threads.value.length + 1
    threads.value.unshift({ id: currentId.value, title: user, messages: [] })
  }
  current.value?.messages.push({ user, reply })
  draft.value = ''
  focusComposer()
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
        Nexo <span>Demo</span>
        <button class="start" aria-label="Nuevo chat" title="Nuevo chat" @click="select()"><SquarePen :size="20" /></button>
      </header>
      <div v-if="current" ref="log" class="log" role="log" aria-label="Mensajes">
        <div class="conversation">
          <div v-for="(pair, i) in current.messages" :key="i">
            <p class="question">{{ pair.user }}</p>
            <div class="answer"><img src="/nexo.svg" alt="Nexo" width="28" height="28"><p>{{ pair.reply }}</p></div>
          </div>
        </div>
      </div>
      <div class="composer" :class="{ welcome: !current }">
        <template v-if="!current">
          <img src="/nexo.svg" alt="" width="64" height="64">
          <h1>¿En qué te puedo ayudar?</h1>
        </template>
        <form @submit.prevent="send(draft)">
          <textarea ref="input" v-model="draft" rows="1" maxlength="4000" aria-label="Mensaje para Nexo" placeholder="Escribe un mensaje…" @keydown.enter="onEnter"></textarea>
          <button type="submit" aria-label="Enviar mensaje" :disabled="!draft.trim()"><ArrowUp :size="22" /></button>
        </form>
        <div v-if="!current" class="examples">
          <button v-for="example in examples" :key="example.label" @click="send(example.label)">
            <component :is="example.icon" :size="17" />{{ example.label }}
          </button>
        </div>
      </div>
      <footer>Demo con respuestas de ejemplo. Los chats se borran al recargar.</footer>
    </main>
  </div>
</template>
