// RAG de DataOps: puente entre la página /rag/ del portafolio y la API del RAG en la compu de Zeth.
//
//   navegador ──► zethalvarezh.com/api/rag (este Worker)
//             ──► nexo-api.zethalvarezh.com/rag/* (mismo túnel y misma llave de Access que Zeth IA)
//             ──► FastAPI en 127.0.0.1:8100 ──► PostgreSQL + pgvector (Docker) y Ollama
//
// Rutas:
//   POST /api/rag          { question, history?: [{ role: "user" | "assistant", content }] }
//                          → { answer, sources }
//   GET  /api/rag/status   → { online: true | false }
//
// A diferencia de Zeth IA, no hay respaldo en la nube: las respuestas salen de la base de datos de la
// compu (documentos indexados, pedidos y ventas). Si está apagada, el chat muestra "dormido".

import { accessHeaders, guardPost, json } from './http.js';

const MAX_QUESTION_CHARS = 1000; // igual que la API del RAG
const MAX_HISTORY = 6; // mensajes anteriores que se reenvían (la API acepta hasta 10)
const MAX_HISTORY_CHARS = 4000; // por mensaje, igual que la API
const RAG_TIMEOUT_MS = 90_000; // Cloudflare corta en 100 s; cargar el modelo en memoria tarda

const SLEEPING_MESSAGE =
  'El asistente de DataOps está dormido 😴 La computadora donde corre está apagada. Inténtalo más tarde.';

export async function handleRagStatus(env, cors) {
  return json({ online: await isRagOnline(env) }, 200, cors);
}

export async function handleRagAsk(request, env, cors) {
  const denied = await guardPost(request, env, cors, 'rag');
  if (denied) return denied;

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'El cuerpo debe ser JSON.' }, 400, cors);
  }

  const result = validateAsk(body);
  if (result.error) return json({ error: result.error }, 400, cors);

  let res;
  try {
    res = await fetch(`${env.RAG_URL}/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...accessHeaders(env) },
      body: JSON.stringify(result.payload),
      signal: AbortSignal.timeout(RAG_TIMEOUT_MS),
    });
  } catch (err) {
    if (err?.name === 'TimeoutError') {
      return json({ error: 'La respuesta tardó demasiado. Inténtalo de nuevo.' }, 504, cors);
    }
    console.error('No se pudo contactar al RAG:', err);
    return json({ error: SLEEPING_MESSAGE, sleeping: true }, 503, cors);
  }

  const data = await readJson(res);

  if (res.ok && typeof data?.answer === 'string') {
    const sources = Array.isArray(data.sources) ? data.sources.filter((s) => typeof s === 'string') : [];
    return json({ answer: data.answer, sources }, 200, cors);
  }

  // La API respondió con su propio error (JSON con "detail"): PostgreSQL u Ollama caídos (503),
  // pregunta inválida (422) o un error interno (500). Sus mensajes ya son aptos para el usuario.
  if (typeof data?.detail === 'string') {
    return json({ error: data.detail }, res.status === 422 ? 400 : res.status, cors);
  }
  if (res.status === 422) {
    return json({ error: `Escribe una pregunta de hasta ${MAX_QUESTION_CHARS} caracteres.` }, 400, cors);
  }

  // 530 = túnel apagado; 502/503/504 = el túnel está arriba pero la API no responde.
  // Otro código (401/403) casi siempre es la llave de Cloudflare Access mal puesta.
  if (![502, 503, 504, 530].includes(res.status)) {
    console.error(`El RAG respondió ${res.status}`);
  }
  return json({ error: SLEEPING_MESSAGE, sleeping: true }, 503, cors);
}

function validateAsk(body) {
  const question = typeof body?.question === 'string' ? body.question.trim() : '';
  if (!question) return { error: 'Falta la pregunta.' };
  if (question.length > MAX_QUESTION_CHARS) {
    return { error: `La pregunta puede tener como máximo ${MAX_QUESTION_CHARS} caracteres.` };
  }

  const rawHistory = body.history ?? [];
  if (!Array.isArray(rawHistory)) return { error: 'history debe ser una lista de mensajes.' };

  const history = [];
  for (const m of rawHistory.slice(-MAX_HISTORY)) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string') {
      return { error: 'Cada mensaje de history necesita role ("user" o "assistant") y content (texto).' };
    }
    history.push({ role: m.role, content: m.content.slice(0, MAX_HISTORY_CHARS) });
  }

  return { payload: { question, history } };
}

async function readJson(res) {
  const type = res.headers.get('Content-Type') ?? '';
  if (!type.includes('application/json')) return null;
  return res.json().catch(() => null);
}

// "En línea" solo si la API responde y tiene listas la base de datos y los modelos.
async function isRagOnline(env) {
  try {
    const res = await fetch(`${env.RAG_URL}/ready`, {
      headers: accessHeaders(env),
      signal: AbortSignal.timeout(5000),
    });
    return res.ok;
  } catch {
    return false;
  }
}
