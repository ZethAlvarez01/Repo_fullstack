// Nexo Worker: puente entre el chat del portafolio y Ollama en la compu de casa.
//
//   navegador ──► zethalvarezh.com/api/nexo (este Worker)
//             ──► nexo-api.zethalvarezh.com (Cloudflare Access + túnel)
//             ──► Ollama ──► Nemotron
//
// Rutas:
//   POST /api/nexo         { messages: [{ role: "user" | "assistant", content }] }
//                          → respuesta en texto plano, en streaming
//   GET  /api/nexo/status  → { online: true | false }

const SYSTEM_PROMPT = `Eres Nexo, un asistente de IA de uso general. Vives en el portafolio web de Zeth y corres como un modelo local en su computadora, pero puedes ayudar con cualquier tema: programación, explicaciones, ideas, redacción, estudio o lo que te pregunten.
Responde en español, con un tono amable y directo. No seas breve, da todos los detalles posibles, sé un experto en el tema que te pregunten.
Si no sabes algo, dilo.
No hables de la vida personal de Zeth ni inventes datos sobre él; si te preguntan, di amablemente que de eso no puedes hablar.
El chat muestra texto plano: no uses Markdown. Nada de asteriscos, almohadillas, guiones bajos para dar formato, tablas ni bloques de código con comillas invertidas.
Si necesitas una lista, escribe cada punto en su propia línea empezando con un número o con "•".`;

const MAX_MESSAGES = 20; // solo se mandan los últimos N mensajes al modelo
const MAX_CHARS_PER_MESSAGE = 4000; // igual que el maxlength del textarea
const MAX_CHARS_PER_REPLY = 16000; // las respuestas anteriores de Nexo que el chat reenvía como historial
const MAX_TOTAL_CHARS = 40000; // ~10k tokens; si se pasa, se dejan fuera los mensajes más viejos
const MAX_REPLY_TOKENS = 2000; // ~1400 palabras; el prompt pide respuestas detalladas
const UPSTREAM_TIMEOUT_MS = 60_000; // tiempo máximo para que el modelo empiece a responder (cargarlo en memoria tarda)

const SLEEPING_MESSAGE = 'Nexo está dormido 😴 La computadora donde vive está apagada. Inténtalo más tarde.';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = corsHeaders(request, env);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: cors ? 204 : 403, headers: cors ?? {} });
    }

    if (url.pathname === '/api/nexo/status' && request.method === 'GET') {
      const online = await isOllamaOnline(env);
      return json({ online }, 200, cors);
    }

    if (url.pathname === '/api/nexo' && request.method === 'POST') {
      return handleChat(request, env, cors);
    }

    return json({ error: 'No encontrado.' }, 404, cors);
  },
};

async function handleChat(request, env, cors) {
  // Los navegadores siempre mandan Origin en un POST; sin él, no viene de tu página.
  if (!cors || !request.headers.get('Origin')) {
    return json({ error: 'Origen no permitido.' }, 403);
  }

  const ip = request.headers.get('CF-Connecting-IP') ?? 'desconocida';
  const { success } = await env.RATE_LIMITER.limit({ key: ip });
  if (!success) {
    return json({ error: 'Vas muy rápido. Espera un minuto y vuelve a intentar.' }, 429, cors);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'El cuerpo debe ser JSON.' }, 400, cors);
  }

  const result = validateMessages(body?.messages);
  if (result.error) {
    return json({ error: result.error }, 400, cors);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  let upstream;
  try {
    upstream = await fetch(`${env.OLLAMA_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...accessHeaders(env) },
      body: JSON.stringify({
        model: env.MODEL,
        messages: [{ role: 'system', content: SYSTEM_PROMPT }, ...result.messages],
        stream: true,
        think: false,
        options: { num_predict: MAX_REPLY_TOKENS },
      }),
      signal: controller.signal,
    });
  } catch (err) {
    console.error('No se pudo contactar a Ollama:', err);
    return json({ error: SLEEPING_MESSAGE, sleeping: true }, 503, cors);
  } finally {
    clearTimeout(timer);
  }

  if (!upstream.ok) {
    return upstreamError(upstream, cors);
  }

  const text = upstream.body
    .pipeThrough(new TextDecoderStream())
    .pipeThrough(ndjsonToText())
    .pipeThrough(new TextEncoderStream());

  return new Response(text, {
    headers: {
      ...cors,
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function validateMessages(messages) {
  if (!Array.isArray(messages) || messages.length === 0) {
    return { error: 'Falta la lista de mensajes.' };
  }

  const recent = messages.slice(-MAX_MESSAGES);

  for (const m of recent) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string') {
      return { error: 'Cada mensaje necesita role ("user" o "assistant") y content (texto).' };
    }
    const limit = m.role === 'user' ? MAX_CHARS_PER_MESSAGE : MAX_CHARS_PER_REPLY;
    if (m.content.length > limit) {
      return { error: `Cada mensaje puede tener como máximo ${MAX_CHARS_PER_MESSAGE} caracteres.` };
    }
  }

  if (recent.at(-1).role !== 'user') {
    return { error: 'El último mensaje debe ser del usuario.' };
  }

  // Si la conversación es muy larga, se quedan fuera los mensajes más viejos
  // (el modelo "olvida" el principio) en lugar de rechazar la pregunta.
  let total = recent.reduce((sum, m) => sum + m.content.length, 0);
  while (total > MAX_TOTAL_CHARS && recent.length > 1) {
    total -= recent.shift().content.length;
  }
  while (recent[0].role !== 'user') recent.shift();

  return { messages: recent.map(({ role, content }) => ({ role, content })) };
}

// Ollama responde una línea JSON por fragmento; aquí solo dejamos el texto.
function ndjsonToText() {
  let buffer = '';

  const emit = (line, controller) => {
    if (!line.trim()) return;
    try {
      const chunk = JSON.parse(line);
      if (chunk.error) {
        console.error('Error de Ollama a media respuesta:', chunk.error);
        controller.enqueue('\n\n[Nexo tuvo un problema y no pudo terminar la respuesta.]');
      } else if (chunk.message?.content) {
        controller.enqueue(chunk.message.content);
      }
    } catch {
      // Línea incompleta o inesperada: la ignoramos.
    }
  };

  return new TransformStream({
    transform(piece, controller) {
      buffer += piece;
      const lines = buffer.split('\n');
      buffer = lines.pop();
      for (const line of lines) emit(line, controller);
    },
    flush(controller) {
      emit(buffer, controller);
    },
  });
}

async function upstreamError(upstream, cors) {
  const status = upstream.status;
  const detail = (await upstream.text().catch(() => '')).slice(0, 300);

  // 530 = túnel desconectado (error 1033); 502/503/504 = el túnel está arriba pero Ollama no responde.
  if ([502, 503, 504, 530].includes(status)) {
    return json({ error: SLEEPING_MESSAGE, sleeping: true }, 503, cors);
  }

  // 401/403 casi siempre es la llave de Cloudflare Access mal puesta.
  console.error(`Ollama respondió ${status}:`, detail);
  return json({ error: 'Nexo no está disponible en este momento.' }, 502, cors);
}

async function isOllamaOnline(env) {
  try {
    const res = await fetch(`${env.OLLAMA_URL}/api/tags`, {
      headers: accessHeaders(env),
      signal: AbortSignal.timeout(5000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function accessHeaders(env) {
  return {
    'CF-Access-Client-Id': env.CF_ACCESS_CLIENT_ID ?? '',
    'CF-Access-Client-Secret': env.CF_ACCESS_CLIENT_SECRET ?? '',
  };
}

// Devuelve los encabezados CORS si el origen está permitido; null si no.
// Las peticiones sin Origin (como GET desde la misma página) se permiten.
function corsHeaders(request, env) {
  const origin = request.headers.get('Origin');
  if (!origin) return {};

  const allowed = env.ALLOWED_ORIGINS.split(',').map((o) => o.trim());
  if (!allowed.includes(origin)) return null;

  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function json(data, status, cors) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...(cors ?? {}), 'Content-Type': 'application/json; charset=utf-8' },
  });
}
