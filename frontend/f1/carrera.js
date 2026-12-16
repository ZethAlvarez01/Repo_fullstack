// Repetición de OpenF1 preparada con tools/export_f1.py.
const T_INICIO = -10             // segundos antes de la salida (autos en parrilla)
const COLA_SEG = 2.5             // largo de la estela detrás de cada auto (en segundos de carrera)
const SALTO_MAX = 3              // si faltan datos más de 3 s, el auto se queda quieto en vez de "teletransportarse"

const NEUMATICOS = {
    SOFT:         { letra: "S", color: "#ff3b3b" },
    MEDIUM:       { letra: "M", color: "#ffd12e" },
    HARD:         { letra: "H", color: "#eef0f5" },
    INTERMEDIATE: { letra: "I", color: "#39c25a" },
    WET:          { letra: "W", color: "#3b82ff" },
}

const $ = id => document.getElementById(id)


// =====================================================================
//  1) CARGA DE DATOS
// =====================================================================

async function cargarCarrera() {
    try {
        const respuesta = await fetch('./carrera.json')
        if (!respuesta.ok) throw new Error(`Error ${respuesta.status}`)
        return await respuesta.json()
    } catch (error) {
        document.querySelector('.cargando-titulo').textContent = 'No se pudo cargar la carrera'
        $('reintentar').hidden = false
        throw error
    }
}

const { sesion, pista, pilotos, mensajes, metricas } = await cargarCarrera()
mensajes.sort((a, b) => a.t - b.t)
const autos = pilotos.map(({ recorrido, vueltas, posiciones, ...piloto }) => {
    vueltas.sort((a, b) => a.t - b.t)
    const ultima = vueltas.at(-1)
    return {
        ...piloto,
        ...recorrido,
        vueltas,
        posiciones: posiciones.map(([t, pos]) => ({ t, pos })).sort((a, b) => a.t - b.t),
        tFinal: ultima ? ultima.t + (ultima.duracion ?? 0) : Infinity,
    }
})

const T_FIN = sesion.duracion
const T_BANDERA = mensajes.find(m => m.mensaje === "CHEQUERED FLAG")?.t ?? T_FIN


// =====================================================================
//  2) AYUDANTES DE TIEMPO
// =====================================================================

// último índice i tal que lista[i] <= t (búsqueda binaria), -1 si no hay
function buscar(lista, t) {
    let bajo = 0, alto = lista.length - 1, r = -1
    while (bajo <= alto) {
        const medio = (bajo + alto) >> 1
        if (lista[medio] <= t) { r = medio; bajo = medio + 1 }
        else alto = medio - 1
    }
    return r
}

// último elemento {t, ...} que ya ocurrió
function ultimo(lista, t) {
    let r = null
    for (const e of lista) {
        if (e.t <= t) r = e
        else break
    }
    return r
}

// posición (x, y) del auto en el segundo t, interpolando entre muestras GPS
function posicionEn(auto, t) {
    const T = auto.t, n = T.length
    if (n === 0 || t > T[n - 1] + 5) return null
    const i = Math.max(0, buscar(T, t))
    if (i >= n - 1) return [auto.x[n - 1], auto.y[n - 1]]

    const dt = T[i + 1] - T[i]
    if (dt > SALTO_MAX) return [auto.x[i], auto.y[i]]

    const a = Math.min(1, Math.max(0, (t - T[i]) / dt))
    return [
        auto.x[i] + (auto.x[i + 1] - auto.x[i]) * a,
        auto.y[i] + (auto.y[i + 1] - auto.y[i]) * a,
    ]
}

// todo lo que pasa con un auto en el segundo t
function estadoAuto(auto, t) {
    const vuelta = ultimo(auto.vueltas, t)?.n ?? 1
    const completas = auto.vueltas.filter(v => v.duracion && v.t + v.duracion <= t)
    const stint = auto.neumaticos.find(s => vuelta >= s.desde && vuelta <= (s.hasta ?? 999))

    let situacion = ""
    if (t >= auto.tFinal) situacion = auto.tFinal >= T_BANDERA - 1 ? "FIN" : "OUT"
    else if (auto.pits.some(p => t >= p.t && t <= p.t + (p.duracion ?? 25))) situacion = "PIT"

    return {
        posicion: ultimo(auto.posiciones, t)?.pos ?? 99,
        vuelta,
        ultimaVuelta: completas.at(-1)?.duracion ?? null,
        neumatico: stint ? NEUMATICOS[stint.compuesto] : null,
        situacion,
    }
}

function formatoVuelta(seg) {
    if (seg == null) return "–:––.–––"
    const m = Math.floor(seg / 60)
    return `${m}:${(seg - m * 60).toFixed(3).padStart(6, "0")}`
}

function formatoReloj(seg) {
    seg = Math.max(0, Math.floor(seg))
    const h = Math.floor(seg / 3600), m = Math.floor(seg / 60) % 60, s = seg % 60
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
}


// =====================================================================
//  3) CANVAS: escala y dibujo de la pista
// =====================================================================

const mapa = document.querySelector(".mapa")
const capaPista = $("capa-pista"), capaAutos = $("capa-autos")
const pPista = capaPista.getContext("2d"), pAutos = capaAutos.getContext("2d")

// límites de todas las coordenadas (pista + autos, para que quepa el pit lane)
let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
function incluir(x, y) {
    if (x < minX) minX = x; if (x > maxX) maxX = x
    if (y < minY) minY = y; if (y > maxY) maxY = y
}
pista.forEach(([x, y]) => incluir(x, y))
autos.forEach(a => { for (let i = 0; i < a.t.length; i += 5) incluir(a.x[i], a.y[i]) })

let ancho = 0, alto = 0, escala = 1, offX = 0, offY = 0, k = 1

function aPantalla(x, y) {
    return [offX + (x - minX) * escala, offY + (maxY - y) * escala]  // Y invertido
}

function ajustarTamano() {
    const dpr = window.devicePixelRatio || 1
    ancho = mapa.clientWidth
    alto = mapa.clientHeight
    for (const c of [capaPista, capaAutos]) {
        c.width = ancho * dpr
        c.height = alto * dpr
    }
    pPista.setTransform(dpr, 0, 0, dpr, 0, 0)
    pAutos.setTransform(dpr, 0, 0, dpr, 0, 0)

    const margen = Math.min(70, Math.min(ancho, alto) * 0.12)
    escala = Math.min((ancho - 2 * margen) / (maxX - minX), (alto - 2 * margen) / (maxY - minY))
    offX = (ancho - (maxX - minX) * escala) / 2
    offY = (alto - (maxY - minY) * escala) / 2
    k = Math.min(1.5, Math.max(0.7, Math.min(ancho, alto) / 700))  // grosor según tamaño

    dibujarPista()
    dibujarAutos(tiempo)
}

function trazarPista(g) {
    g.beginPath()
    pista.forEach(([x, y], i) => {
        const [px, py] = aPantalla(x, y)
        i === 0 ? g.moveTo(px, py) : g.lineTo(px, py)
    })
    g.closePath()
}

function dibujarPista() {
    const g = pPista
    g.clearRect(0, 0, ancho, alto)
    g.lineJoin = g.lineCap = "round"
    trazarPista(g)

    // resplandor rojo de fondo
    g.save()
    g.shadowColor = "rgba(225, 6, 0, 0.45)"
    g.shadowBlur = 40 * k
    g.strokeStyle = "#1a1d28"
    g.lineWidth = 26 * k
    g.stroke()
    g.restore()

    g.strokeStyle = "#3d4253"; g.lineWidth = 20 * k; g.stroke()  // borde (pianos)
    g.strokeStyle = "#15171f"; g.lineWidth = 15 * k; g.stroke()  // asfalto

    g.setLineDash([1, 9 * k])                                      // línea central punteada
    g.strokeStyle = "rgba(255, 255, 255, 0.18)"
    g.lineWidth = 1.5 * k
    g.stroke()
    g.setLineDash([])

    // línea de meta a cuadros
    const [ax, ay] = aPantalla(...pista[0])
    const [bx, by] = aPantalla(...pista[3])
    const angulo = Math.atan2(by - ay, bx - ax)
    const lado = 3.4 * k
    g.save()
    g.translate(ax, ay)
    g.rotate(angulo)
    for (let fila = 0; fila < 2; fila++) {
        for (let i = -3; i < 3; i++) {
            g.fillStyle = (i + fila) % 2 === 0 ? "#ffffff" : "#111111"
            g.fillRect(fila * lado - lado, i * lado, lado, lado)
        }
    }
    g.restore()
}


// =====================================================================
//  4) AUTOS
// =====================================================================

function dibujarAutos(t) {
    const g = pAutos
    g.clearRect(0, 0, ancho, alto)

    // el líder se dibuja al final para quedar encima
    const orden = autos
        .map(a => ({ a, pos: ultimo(a.posiciones, t)?.pos ?? 99 }))
        .sort((p, q) => q.pos - p.pos)

    for (const { a, pos } of orden) {
        const actual = posicionEn(a, t)
        if (!actual) continue
        const [cx, cy] = aPantalla(...actual)

        // estela
        const PASOS = 14
        let previo = [cx, cy]
        g.lineCap = "round"
        for (let s = 1; s <= PASOS; s++) {
            const p = posicionEn(a, t - (s * COLA_SEG) / PASOS)
            if (!p) break
            const [px, py] = aPantalla(...p)
            const f = 1 - s / PASOS
            g.globalAlpha = 0.75 * f
            g.strokeStyle = a.color
            g.lineWidth = (1 + 6 * f) * k
            g.beginPath()
            g.moveTo(...previo)
            g.lineTo(px, py)
            g.stroke()
            previo = [px, py]
        }
        g.globalAlpha = 1

        // auto
        g.save()
        g.shadowColor = a.color
        g.shadowBlur = 18 * k
        g.fillStyle = a.color
        g.beginPath()
        g.arc(cx, cy, 7.5 * k, 0, Math.PI * 2)
        g.fill()
        g.restore()
        g.lineWidth = 2.2 * k
        g.strokeStyle = "#ffffff"
        g.stroke()

        // etiqueta "P3 NOR"
        const texto = a.acronimo
        const posTexto = pos < 99 ? `P${pos}` : ""
        g.font = `700 ${12 * k}px "Titillium Web", sans-serif`
        const wTexto = g.measureText(texto).width
        g.font = `900 ${11 * k}px "Titillium Web", sans-serif`
        const wPos = g.measureText(posTexto).width
        const h = 20 * k, pad = 6 * k
        const ex = cx + 12 * k, ey = cy - h - 8 * k
        const w = wPos + wTexto + pad * 3 + 3 * k

        g.fillStyle = "rgba(8, 9, 13, 0.88)"
        g.beginPath()
        g.roundRect(ex, ey, w, h, 5 * k)
        g.fill()
        g.fillStyle = a.color
        g.fillRect(ex, ey, 3 * k, h)

        g.textBaseline = "middle"
        g.fillStyle = "#9097a8"
        g.fillText(posTexto, ex + 3 * k + pad, ey + h / 2 + 1)
        g.font = `700 ${12 * k}px "Titillium Web", sans-serif`
        g.fillStyle = "#ffffff"
        g.fillText(texto, ex + 3 * k + pad * 2 + wPos, ey + h / 2 + 1)
    }
}


// =====================================================================
//  5) PANEL LATERAL Y BARRA SUPERIOR
// =====================================================================

// encabezado del evento
$("evento-nombre").textContent = sesion.gran_premio
$("evento-detalle").textContent = `${sesion.circuito} · ${sesion.sesion} · ${sesion.anio}`
$("vuelta-total").textContent = `/ ${sesion.vueltas_totales}`
if (sesion.bandera_pais) {
    $("bandera").src = sesion.bandera_pais
    $("bandera").hidden = false
}
document.title = `${sesion.gran_premio} · Race Tracker`

// filas de la tabla (se crean una vez, luego solo se actualizan)
const tabla = $("tabla")
const FILA = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--fila"))
tabla.style.height = `${autos.length * FILA}px`

for (const a of autos) {
    const li = document.createElement("li")
    li.className = "fila"
    li.style.setProperty("--color", a.color)
    li.innerHTML = `
        <div class="fila-pos">–</div>
        <div class="fila-raya"></div>
        <div class="fila-foto">${a.numero}</div>
        <div class="fila-nombre">
            <div class="fila-acronimo">${a.acronimo}<small>#${a.numero}</small></div>
            <div class="fila-equipo">${a.equipo}</div>
        </div>
        <div class="fila-datos">
            <div class="fila-tiempo">
                <div class="fila-tiempo-valor">–</div>
                <div class="fila-tiempo-etiqueta">Últ. vuelta</div>
            </div>
            <div class="fila-situacion"></div>
            <div class="neumatico"></div>
        </div>`
    if (a.foto) {
        const img = new Image()
        img.alt = a.nombre
        img.onload = () => li.querySelector(".fila-foto").replaceChildren(img)
        img.src = a.foto
    }
    tabla.append(li)
    a.fila = {
        li,
        pos: li.querySelector(".fila-pos"),
        tiempo: li.querySelector(".fila-tiempo-valor"),
        situacion: li.querySelector(".fila-situacion"),
        neumatico: li.querySelector(".neumatico"),
    }
}

function actualizarTabla(t) {
    const estados = autos.map(a => ({ a, e: estadoAuto(a, t) }))
    estados.sort((p, q) => p.e.posicion - q.e.posicion)

    estados.forEach(({ a, e }, i) => {
        const f = a.fila
        f.li.style.transform = `translateY(${i * FILA}px)`
        f.pos.textContent = e.posicion < 99 ? e.posicion : "–"
        f.tiempo.textContent = formatoVuelta(e.ultimaVuelta)

        const htmlSituacion = e.situacion === "PIT" ? `<span class="etiqueta-pit">PIT</span>`
            : e.situacion === "FIN" ? `<span class="etiqueta-fin" title="Terminó">··</span>`
            : e.situacion === "OUT" ? `<span class="etiqueta-pit">OUT</span>` : ""
        if (f.situacion.innerHTML !== htmlSituacion) f.situacion.innerHTML = htmlSituacion

        if (e.neumatico) {
            f.neumatico.textContent = e.neumatico.letra
            f.neumatico.style.setProperty("--compuesto", e.neumatico.color)
        }
    })

    // vuelta de la carrera = la más alta entre nuestros pilotos
    const vuelta = Math.min(sesion.vueltas_totales, Math.max(...estados.map(x => x.e.vuelta)))
    $("vuelta-actual").textContent = vuelta
}

// estado de la pista (safety car, bandera roja...) según los mensajes
function estadoPista(t) {
    let estado = "verde"
    for (const m of mensajes) {
        if (m.t > t) break
        const txt = m.mensaje
        if (m.categoria === "SafetyCar") {
            if (txt.includes("DEPLOYED")) estado = txt.startsWith("VSC") || txt.includes("VIRTUAL") ? "vsc" : "sc"
            else if (/ENDING|IN THIS LAP|WITHDRAWN/.test(txt)) estado = "verde"
        }
        if (m.bandera === "RED") estado = "roja"
        if (m.bandera === "GREEN" && estado === "roja") estado = "verde"
        if (m.bandera === "CHEQUERED") estado = "cuadros"
    }
    return estado
}

const ESTADOS = {
    verde:   ["PISTA LIBRE", "pill-verde"],
    vsc:     ["VIRTUAL SAFETY CAR", "pill-amarillo"],
    sc:      ["SAFETY CAR", "pill-amarillo"],
    roja:    ["BANDERA ROJA", "pill-rojo"],
    cuadros: ["BANDERA A CUADROS", "pill-cuadros"],
}

function actualizarEstado(t) {
    const [texto, clase] = ESTADOS[estadoPista(t)]
    const pill = $("estado-pista")
    if (pill.textContent !== texto) {
        pill.textContent = texto
        pill.className = `pill ${clase}`
    }
    $("reloj").textContent = formatoReloj(t)
}

// feed de mensajes
const COLOR_BANDERA = {
    YELLOW: "#ffcf2e", "DOUBLE YELLOW": "#ffcf2e", RED: "#ff4d4d",
    GREEN: "#1fd16b", CLEAR: "#1fd16b", CHEQUERED: "#ffffff",
}
let mensajesMostrados = -1

function actualizarMensajes(t) {
    const visibles = mensajes.filter(m => m.t <= t)
    if (visibles.length === mensajesMostrados) return
    mensajesMostrados = visibles.length

    $("mensajes").replaceChildren(...visibles.slice(-6).reverse().map(m => {
        const li = document.createElement("li")
        li.className = "mensaje"
        const color = COLOR_BANDERA[m.bandera] ?? (m.categoria === "SafetyCar" ? "#ffcf2e" : null)
        if (color) li.style.setProperty("--color-msg", color)
        li.innerHTML = `<span class="mensaje-vuelta">V${m.vuelta ?? "–"}</span><span class="mensaje-texto"></span>`
        li.querySelector(".mensaje-texto").textContent = m.mensaje
        return li
    }))
}


// =====================================================================
//  6) CONTROLES DE REPRODUCCIÓN
// =====================================================================

// se puede empezar en otro momento con ?t=segundos  (ej: /?t=1020 = primera parada en pits)
const tUrl = parseFloat(new URLSearchParams(location.search).get("t"))
let tiempo = Number.isFinite(tUrl) ? Math.min(T_FIN, Math.max(T_INICIO, tUrl)) : T_INICIO
let velocidad = 10
let reproduciendo = false

const barra = $("barra-tiempo")
barra.min = T_INICIO
barra.max = T_FIN
barra.disabled = false

function actualizarBarra() {
    barra.value = tiempo
    const avance = ((tiempo - T_INICIO) / (T_FIN - T_INICIO)) * 100
    barra.style.setProperty("--avance", `${avance}%`)
}

barra.addEventListener("input", () => {
    tiempo = parseFloat(barra.value)
    mensajesMostrados = -1
    actualizarTodo()
})

function reproducir(si) {
    reproduciendo = si
    if (si && tiempo >= T_FIN) tiempo = T_INICIO
    // (los <svg> no tienen la propiedad .hidden, por eso toggleAttribute)
    $("icono-play").toggleAttribute("hidden", si)
    $("icono-pausa").toggleAttribute("hidden", !si)
}

const btnPlay = $("btn-play")
btnPlay.disabled = false
btnPlay.addEventListener("click", () => reproducir(!reproduciendo))
const analisis = $("analisis")
for (const dato of metricas) {
    const piloto = autos.find(a => a.numero === dato.pilot)
    const fila = $("resultados").insertRow()
    for (const valor of [piloto.acronimo, dato.laps, formatoVuelta(dato.average), formatoVuelta(dato.fastest)]) {
        fila.insertCell().textContent = valor
    }
}
let reanudar = false
$("comparar").disabled = false
$("comparar").addEventListener("click", () => {
    reanudar = reproduciendo
    reproducir(false)
    analisis.showModal()
})
analisis.addEventListener("close", () => reproducir(reanudar))
document.addEventListener("keydown", e => {
    if (e.code !== "Space" || analisis.open || e.target.closest("button, input, a")) return
    e.preventDefault()
    reproducir(!reproduciendo)
})

for (const btn of document.querySelectorAll("#velocidades button")) {
    btn.addEventListener("click", () => {
        velocidad = Number(btn.dataset.vel)
        document.querySelectorAll("#velocidades button").forEach(b => b.classList.toggle("activo", b === btn))
    })
}

// marcas de vuelta bajo la barra (cada 10 vueltas, con el auto que más vueltas dio)
const referencia = autos.reduce((a, b) => (b.vueltas.length > a.vueltas.length ? b : a))
for (const v of referencia.vueltas) {
    if (v.n % 10 !== 0) continue
    const marca = document.createElement("span")
    marca.textContent = `V${v.n}`
    marca.style.left = `${((v.t - T_INICIO) / (T_FIN - T_INICIO)) * 100}%`
    $("marcas-vueltas").append(marca)
}


// =====================================================================
//  7) BUCLE PRINCIPAL
// =====================================================================

function actualizarTodo() {
    actualizarTabla(tiempo)
    actualizarEstado(tiempo)
    actualizarMensajes(tiempo)
    actualizarBarra()
}

let antes = performance.now()
let ultimaUI = 0

function cuadro(ahora) {
    const dt = (ahora - antes) / 1000
    antes = ahora

    if (reproduciendo) {
        tiempo = Math.min(T_FIN, tiempo + dt * velocidad)
        if (tiempo >= T_FIN) reproducir(false)
    }

    dibujarAutos(tiempo)

    // el texto (tabla, reloj...) no necesita 60 fps: 10 veces por segundo basta
    if (ahora - ultimaUI > 100) {
        actualizarTodo()
        ultimaUI = ahora
    }
    requestAnimationFrame(cuadro)
}

new ResizeObserver(ajustarTamano).observe(mapa)
await document.fonts.ready
ajustarTamano()
actualizarTodo()
setTimeout(() => tabla.classList.add("lista"), 100)
$("cargando").classList.add("oculto")
reproducir(true)
requestAnimationFrame(cuadro)
