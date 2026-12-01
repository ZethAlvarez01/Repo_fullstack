<script setup lang="ts">
import { ref } from 'vue'

const nombre = ref('')
const correo = ref('')
const mensaje = ref('')
const enviando = ref(false)
const estado = ref('')
const exito = ref(false)
const apiUrl = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

async function enviar() {
  enviando.value = true
  estado.value = ''
  exito.value = false

  try {
    if (!apiUrl) throw new Error('API no configurada')
    const respuesta = await fetch(`${apiUrl}/contacto`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nombre: nombre.value, correo: correo.value, mensaje: mensaje.value }),
    })
    if (!respuesta.ok) throw new Error('Error al enviar')
    estado.value = 'Mensaje enviado. Te responderé pronto.'
    exito.value = true
    nombre.value = ''
    correo.value = ''
    mensaje.value = ''
  } catch {
    estado.value = 'No pude enviarlo ahora. Escríbeme directamente al correo de esta sección.'
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <form class="contact-form" @submit.prevent="enviar">
    <div class="form-head">
      <h3>Envíame un mensaje</h3>
      <p>Respuesta directa a tu correo.</p>
    </div>
    <label><span>Nombre</span><input v-model="nombre" name="nombre" autocomplete="name" placeholder="Tu nombre" maxlength="100" required></label>
    <label><span>Correo</span><input v-model="correo" name="correo" type="email" autocomplete="email" placeholder="nombre@correo.com" required></label>
    <label><span>Mensaje</span><textarea v-model="mensaje" name="mensaje" placeholder="Cuéntame sobre tu proyecto" maxlength="3000" required /></label>
    <button class="btn btn--solid" type="submit" :disabled="enviando" :aria-busy="enviando ? 'true' : undefined">{{ enviando ? 'Enviando…' : 'Enviar mensaje' }}</button>
    <p class="form-status" :class="{ success: exito, error: estado && !exito }" role="status">{{ estado }}</p>
  </form>
</template>

<style scoped>
.contact-form { display: grid; gap: var(--space-lg); }
.form-head { display: grid; gap: var(--space-2xs); }
.form-head h3 { font-size: var(--text-2xl); font-weight: 600; letter-spacing: var(--tracking-display); }
.form-head p { color: var(--color-muted); font-size: var(--text-sm); }
.contact-form label { display: grid; gap: var(--space-xs); }
.contact-form label > span { color: var(--color-ink-2); font: 500 var(--text-sm)/1.2 var(--font-body); }
.contact-form input, .contact-form textarea { width: 100%; min-height: 48px; padding: var(--space-sm) var(--space-md); border: var(--rule-hair) solid var(--color-muted); border-radius: var(--radius-input); background: var(--color-paper); color: var(--color-ink); font: 400 var(--text-md)/1.4 var(--font-body); outline: 2px solid transparent; outline-offset: -2px; transition: background-color var(--dur-short) var(--ease-out); }
.contact-form textarea { min-height: 136px; resize: vertical; }
.contact-form input::placeholder, .contact-form textarea::placeholder { color: var(--color-muted); }
.contact-form input:hover, .contact-form textarea:hover { background: var(--color-paper-2); }
.contact-form input:focus-visible, .contact-form textarea:focus-visible { outline-color: var(--color-focus); }
.contact-form input:user-invalid, .contact-form textarea:user-invalid { border-color: var(--color-error); }
.contact-form .btn { justify-self: start; }
.form-status { min-height: 1lh; color: var(--color-muted); font-size: var(--text-sm); }
.form-status.success { color: var(--color-success); }
.form-status.error { color: var(--color-error); }
@media (max-width: 40rem) { .contact-form .btn { justify-self: stretch; } }
@media (prefers-reduced-motion: reduce) { .contact-form input, .contact-form textarea { transition: none; } }
</style>
