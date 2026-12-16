<script setup lang="ts">
import { nextTick, reactive, ref } from 'vue'
import { ArrowUpRight, Check, LoaderCircle } from '@lucide/vue'

const apiUrl = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
const form = ref<HTMLFormElement>()
const confirmation = ref<HTMLElement>()
const status = ref<'idle' | 'sending' | 'sent' | 'failed'>('idle')
const fields = [
  { name: 'nombre', label: 'Nombre', placeholder: 'Tu nombre', limit: 100 },
  { name: 'correo', label: 'Correo', placeholder: 'nombre@correo.com', limit: 254 },
  { name: 'mensaje', label: 'Mensaje', placeholder: 'Cuéntame sobre tu proyecto', limit: 3000 },
] as const
type Field = typeof fields[number]['name']
const values = reactive({ nombre: '', correo: '', mensaje: '' })
const errors = reactive<Partial<Record<Field, string>>>({})

function validate(name: Field) {
  const value = values[name].trim()
  if (!value) {
    errors[name] = { nombre: 'Escribe tu nombre.', correo: 'Escribe tu correo.', mensaje: 'Escribe un mensaje.' }[name]
  } else if (name === 'correo' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    errors[name] = 'Revisa el correo. Usa un formato como nombre@ejemplo.com.'
  } else {
    delete errors[name]
  }
}

function edit(name: Field, event: Event) {
  values[name] = (event.target as HTMLInputElement | HTMLTextAreaElement).value
  if (status.value === 'failed') status.value = 'idle'
  if (errors[name]) validate(name)
}

async function focusError() {
  await nextTick()
  form.value?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
}

async function enviar() {
  if (status.value === 'sending') return
  status.value = 'idle'
  fields.forEach(({ name }) => validate(name))
  if (Object.keys(errors).length) return focusError()

  status.value = 'sending'
  try {
    if (!apiUrl) throw new Error('API no configurada')
    const response = await fetch(`${apiUrl}/contacto`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombre: values.nombre.trim(), correo: values.correo.trim(), mensaje: values.mensaje.trim(),
      }),
      signal: AbortSignal.timeout(45000),
    })
    if (response.status === 422) {
      const { detail } = await response.json()
      if (Array.isArray(detail) && detail.some(issue => issue.loc?.includes('correo'))) {
        errors.correo = 'Revisa la dirección de correo antes de volver a enviar.'
        status.value = 'idle'
        return focusError()
      }
    }
    if (!response.ok) throw new Error('Error al enviar')
    status.value = 'sent'
    values.nombre = values.correo = values.mensaje = ''
    await nextTick()
    confirmation.value?.focus()
  } catch {
    status.value = 'failed'
  }
}

async function restart() {
  status.value = 'idle'
  await nextTick()
  form.value?.querySelector('input')?.focus()
}
</script>

<template>
  <div v-if="status === 'sent'" class="confirmation">
    <Check aria-hidden="true" :size="42" />
    <h3 ref="confirmation" tabindex="-1">Mensaje enviado</h3>
    <p>Gracias por escribirme. Te responderé por correo.</p>
    <button type="button" class="text-link" @click="restart">Enviar otro mensaje</button>
  </div>
  <form v-else ref="form" novalidate :aria-busy="status === 'sending'" @submit.prevent="enviar">
    <div v-for="field in fields" :key="field.name" class="field">
      <label :for="field.name">{{ field.label }}</label>
      <component
        :is="field.name === 'mensaje' ? 'textarea' : 'input'"
        :id="field.name" :name="field.name"
        :value="values[field.name]"
        :type="field.name === 'mensaje' ? undefined : field.name === 'correo' ? 'email' : 'text'"
        :autocomplete="field.name === 'mensaje' ? undefined : field.name === 'correo' ? 'email' : 'name'"
        :placeholder="field.placeholder" :maxlength="field.limit"
        :aria-invalid="!!errors[field.name]" :aria-describedby="errors[field.name] ? field.name + '-error' : undefined"
        required :readonly="status === 'sending'"
        @input="edit(field.name, $event)"
      />
      <small v-if="errors[field.name]" :id="field.name + '-error'">{{ errors[field.name] }}</small>
    </div>
    <button class="primary" type="submit" :disabled="status === 'sending'">
      {{ status === 'sending' ? 'Enviando…' : status === 'failed' ? 'Reintentar' : 'Enviar mensaje' }}
      <LoaderCircle v-if="status === 'sending'" class="loader" :size="18" aria-hidden="true"/>
      <ArrowUpRight v-else :size="18" aria-hidden="true" />
    </button>
    <p v-if="status === 'failed'" class="failure" role="alert">
      No se pudo confirmar el envío. Intenta de nuevo o <a href="mailto:zethalvarezh@hotmail.com">escríbeme por correo</a>.
    </p>
  </form>
</template>

<style scoped>
form, .confirmation { display: grid; gap: 24px; align-content: center; }
.field { display: grid; gap: 7px; min-width: 0; }
label { font-weight: 600; font-size: 15px; }
input, textarea { width: 100%; min-width: 0; scroll-margin-top: 40px; border: 0; border-bottom: 1px solid #bbb; border-radius: 0; background: transparent; padding: 8px 0 12px; font: inherit; color: inherit; }
textarea { min-height: 108px; resize: vertical; }
input:focus, textarea:focus { outline: none; border-color: currentColor; box-shadow: 0 1px; }
[aria-invalid="true"] { border-color: #aa2727; }
.failure, small { color: #aa2727; font-size: 14px; }
.failure a { text-decoration: underline; }
button { justify-self: start; }
button:disabled { opacity: .7; cursor: wait; }
.loader { animation: spin 1s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
.confirmation { gap: 14px; min-height: 370px; }
.confirmation svg { color: #12754e; }
.confirmation h3 { font-size: 32px; letter-spacing: -.04em; outline: none; }
.confirmation button { margin-top: 16px; }
</style>
