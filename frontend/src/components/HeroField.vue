<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'

// Campo ASCII del hero: ruido a la izquierda que se resuelve, al cruzar el riel,
// en cinco carriles que terminan en los proyectos reales.
type Lane = { name: string; href: string }
const props = defineProps<{ lanes: Lane[] }>()

const RAMP = ' .:-=+*#%@'
const CELL_W = 8
const CELL_H = 16
const LENS = 10
const RESOLVE_MS = 1800

const wrap = ref<HTMLDivElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const live = ref(false)
const placed = ref<{ name: string; href: string; x: number; y: number }[]>([])
let placedKey = ''

type Box = { x0: number; y0: number; x1: number; y1: number }

let ctx: CanvasRenderingContext2D | null = null
let cols = 0
let rows = 0
let raf = 0
let started = 0
let progress = 0
let onScreen = true
let pointerX = -999
let pointerY = -999
let palette: string[] = []
let labelFont = ''
let avoid: Box[] = []
let railAt = -1
let resizer: ResizeObserver | undefined
let watcher: IntersectionObserver | undefined
const motion = window.matchMedia('(prefers-reduced-motion: reduce)')

function hash(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}

function noise(x: number, y: number) {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = x - ix
  const fy = y - iy
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  const a = hash(ix, iy)
  const b = hash(ix + 1, iy)
  const c = hash(ix, iy + 1)
  const d = hash(ix + 1, iy + 1)
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy
}

function fbm(x: number, y: number) {
  return noise(x, y) * 0.6 + noise(x * 2.1, y * 2.1) * 0.28 + noise(x * 4.3, y * 4.3) * 0.12
}

function smooth(edge0: number, edge1: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

function readStyles() {
  const styles = getComputedStyle(wrap.value as HTMLElement)
  const token = (name: string) => styles.getPropertyValue(name).trim()
  palette = ['--color-glyph-1', '--color-glyph-2', '--color-glyph-3', '--color-glyph-4', '--color-accent', '--color-accent-deep'].map(token)
  labelFont = `600 20px ${token('--font-display')}`
}

// Lo que el campo rodea: el titular, la frase y la acción, medidos en celdas.
function measureAvoid() {
  const box = wrap.value?.getBoundingClientRect()
  const hero = wrap.value?.parentElement
  if (!box || !hero) return
  railAt = -1
  avoid = [...hero.querySelectorAll<HTMLElement>('[data-field-avoid]')].map((el) => {
    let rect = el.getBoundingClientRect()
    if (el.dataset.fieldAvoid === 'rail') railAt = Math.round((rect.left - box.left) / CELL_W)
    if (el.tagName !== 'A' && el.tagName !== 'BUTTON') {
      const range = document.createRange()
      range.selectNodeContents(el)
      rect = range.getBoundingClientRect()
    }
    return {
      x0: (rect.left - box.left) / CELL_W,
      y0: (rect.top - box.top) / CELL_H,
      x1: (rect.right - box.left) / CELL_W,
      y1: (rect.bottom - box.top) / CELL_H,
    }
  })
}

function resize() {
  const el = canvas.value
  const box = wrap.value
  if (!el || !box) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const { width, height } = box.getBoundingClientRect()
  cols = Math.ceil(width / CELL_W)
  rows = Math.ceil(height / CELL_H)
  el.width = Math.round(width * dpr)
  el.height = Math.round(height * dpr)
  ctx = el.getContext('2d')
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0)
  measureAvoid()
  draw()
}

function layout() {
  const narrow = cols < 100
  const rail = narrow ? Math.round(cols * 0.04) : railAt > 0 ? railAt : Math.round(cols * 0.44)
  const end = cols - Math.round(cols * (narrow ? 0.05 : 0.04))
  const top = narrow ? 0.07 : 0.1
  const step = narrow ? 0.075 : 0.09
  ctx!.font = labelFont
  const lanes = props.lanes.map((label, index) => {
    const span = Math.ceil(ctx!.measureText(label.name).width / CELL_W)
    return { row: Math.round(rows * (top + index * step)), label: label.name, href: label.href, labelStart: end - span, index }
  })
  return { narrow, rail, lanes }
}

function draw() {
  if (!ctx || !cols || !rows || !props.lanes.length) return
  const ease = 1 - Math.pow(1 - progress, 3)
  const drift = (1 - ease) * 3
  const buckets: string[][] = palette.map(() => [])
  const places: number[][] = palette.map(() => [])
  const { narrow, rail, lanes } = layout()
  const laneRows = new Map(lanes.map((lane) => [lane.row, lane]))
  const railTop = lanes[0].row - 1
  const railBottom = lanes[lanes.length - 1].row
  const railX = rail / cols
  const ledge = avoid.length ? Math.min(...avoid.map((b) => b.y0)) : rows

  const put = (tone: number, char: string, col: number, row: number) => {
    buckets[tone].push(char)
    places[tone].push(col, row)
  }

  for (let row = 0; row < rows; row++) {
    const lane = laneRows.get(row)
    for (let col = 0; col < cols; col++) {
      const nx = col / cols

      if (lane && col >= rail) {
        const reach = rail + (lane.labelStart - rail) * smooth(lane.index * 0.08, 0.6 + lane.index * 0.08, ease)
        if (col < Math.min(reach, lane.labelStart - 1)) {
          const seg = hash(col, row) > 0.62 ? '=' : '-'
          put(col > lane.labelStart - 8 ? 4 : col > lane.labelStart - 24 ? 3 : 2, seg, col, row)
        }
        continue
      }

      if (!narrow && col === rail && row >= railTop && row <= railBottom) {
        put(3, ':', col, row)
        continue
      }

      // A la derecha del riel todo está resuelto: solo los carriles.
      if (!narrow && col >= rail) continue

      // El campo descansa sobre el titular: nada por debajo de su borde superior.
      const above = ledge - row
      if (above <= 0.5) continue
      const clear = smooth(0.5, 5, above)

      // En móvil los carriles corren limpios: el ruido deja libre su banda.
      let nearest = 99
      for (const lane of lanes) nearest = Math.min(nearest, Math.abs(row - lane.row))
      if (narrow && nearest <= 1) continue

      const toward = narrow ? 1 : 1 - smooth(railX - 0.16, railX, nx) * 0.85
      const edge = smooth(0.02, 0.12, nx)
      let value = smooth(0.32, 0.78, fbm(col * 0.045 + drift, row * 0.09 - drift * 0.5))
      // Cerca del riel la masa se concentra en la fila de cada carril: de ahí sale.
      if (!narrow) value += Math.exp(-(nearest * nearest) / 2.4) * smooth(railX - 0.22, railX, nx) * 0.75
      value *= clear * toward * edge * (0.3 + 0.7 * ease)

      const px = (col - pointerX) / LENS
      const py = (row - pointerY) / (LENS / 2)
      const dist = Math.sqrt(px * px + py * py)
      if (dist < 1) value += (1 - dist) * 0.6 * clear

      if (value < 0.1) continue
      const char = RAMP[Math.min(RAMP.length - 1, Math.max(1, Math.round(value * (RAMP.length - 1))))]
      const tone = value > 0.9 ? 5 : value > 0.74 ? 4 : value > 0.55 ? 3 : value > 0.36 ? 2 : value > 0.2 ? 1 : 0
      put(tone, char, col, row)
    }
  }

  ctx.clearRect(0, 0, cols * CELL_W, rows * CELL_H)
  ctx.font = '500 12px "JetBrains Mono", ui-monospace, monospace'
  ctx.textBaseline = 'top'
  buckets.forEach((chars, tone) => {
    if (!chars.length) return
    ctx!.fillStyle = palette[tone]
    const at = places[tone]
    for (let i = 0; i < chars.length; i++) ctx!.fillText(chars[i], at[i * 2] * CELL_W + 1, at[i * 2 + 1] * CELL_H + 2)
  })

  // Los carriles terminan en el nombre del proyecto: enlaces reales encima del lienzo.
  const shown = lanes
    .filter((lane) => ease >= 0.5 + lane.index * 0.07)
    .map((lane) => ({ name: lane.label, href: lane.href, x: lane.labelStart * CELL_W, y: lane.row * CELL_H + CELL_H / 2 }))
  const key = shown.map((lane) => `${lane.href}:${lane.x}:${lane.y}`).join('|')
  if (key !== placedKey) {
    placedKey = key
    placed.value = shown
  }
}

function frame(now: number) {
  raf = 0
  if (!started) started = now
  progress = motion.matches ? 1 : Math.min(1, (now - started) / RESOLVE_MS)
  draw()
  if (progress < 1 && onScreen) raf = requestAnimationFrame(frame)
}

function request() {
  if (!raf && onScreen) raf = requestAnimationFrame(frame)
}

function track(event: PointerEvent) {
  const box = wrap.value?.getBoundingClientRect()
  if (!box) return
  pointerX = (event.clientX - box.left) / CELL_W
  pointerY = (event.clientY - box.top) / CELL_H
  request()
}

function leave() {
  pointerX = -999
  pointerY = -999
  request()
}

onMounted(async () => {
  readStyles()
  resize()
  live.value = true
  resizer = new ResizeObserver(() => resize())
  if (wrap.value) resizer.observe(wrap.value)
  watcher = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
    if (onScreen) request()
  })
  if (wrap.value) watcher.observe(wrap.value)
  window.addEventListener('pointermove', track, { passive: true })
  document.documentElement.addEventListener('pointerleave', leave)
  await document.fonts?.ready
  measureAvoid()
  request()
})

onBeforeUnmount(() => {
  if (raf) cancelAnimationFrame(raf)
  resizer?.disconnect()
  watcher?.disconnect()
  window.removeEventListener('pointermove', track)
  document.documentElement.removeEventListener('pointerleave', leave)
})
</script>

<template>
  <div ref="wrap" class="field" :class="{ 'is-live': live }" aria-hidden="true">
    <canvas ref="canvas" class="field__canvas" />
  </div>
  <nav class="field__lanes" aria-label="Proyectos">
    <a v-for="lane in placed" :key="lane.href" class="field__lane" :href="lane.href" :style="{ transform: `translate(${lane.x}px, ${lane.y}px)` }">{{ lane.name }}</a>
  </nav>
</template>

<style scoped>
.field { position: absolute; inset: 0; background-image: radial-gradient(circle at 1px 1px, var(--color-glyph-1) 1px, transparent 1.5px); background-size: var(--cell-w) var(--cell-h); pointer-events: none; }
.field.is-live { background-image: none; }
.field__canvas { display: block; width: 100%; height: 100%; }
.field__lanes { position: absolute; inset: 0; z-index: var(--z-raised); pointer-events: none; }
.field__lane { position: absolute; top: 0; left: 0; margin-top: -0.5lh; color: var(--color-ink); font: 600 var(--text-lg)/1.2 var(--font-display); letter-spacing: var(--tracking-display); white-space: nowrap; text-decoration: underline; text-decoration-color: transparent; text-underline-offset: 0.2em; pointer-events: auto; border-radius: 2px; transition: color var(--dur-short) var(--ease-out), text-decoration-color var(--dur-short) var(--ease-out); }
.field__lane:hover { color: var(--color-accent-deep); text-decoration-color: var(--color-accent); }
.field__lane:active { color: var(--color-accent-edge); }
.field__lane:focus-visible { outline: 2px solid var(--color-focus); outline-offset: 4px; }
@media (prefers-reduced-motion: reduce) { .field__lane { transition: none; } }
</style>
