// Asistente DataOps. Esta ruta usa exclusivamente los bindings de Cloudflare.
import { guardPost, json } from './http.js';
import { answerDocs, greeting, normalize, standalone } from './rag/chat.js';
import { answerOrders, followUpIds, orderIds } from './rag/orders.js';
import { answerSales } from './rag/sales.js';
import { DIMENSIONS } from './rag/embedding.js';

const MAX_QUESTION_CHARS = 1000;
const MAX_HISTORY = 6;
const MAX_HISTORY_CHARS = 4000;

export async function handleRagStatus(env, cors) {
  let online = false;
  try {
    // Comprobar datos e índice sin gastar inferencias en cada visita.
    const [db, index] = await Promise.all([
      env.RAG_DB.prepare(`SELECT EXISTS(SELECT 1 FROM orders) AND EXISTS(SELECT 1 FROM products)
                         AND EXISTS(SELECT 1 FROM sales) AS ready`).first(),
      env.RAG_INDEX.describe(),
    ]);
    online = Boolean(db?.ready && index.vectorCount > 0 && index.dimensions === DIMENSIONS && env.AI && env.MODEL_CLOUD);
  } catch (err) {
    console.error('RAG: error de disponibilidad', err.name);
  }
  return json({ online }, 200, cors);
}

export async function handleRagAsk(request, env, cors) {
  const denied = await guardPost(request, env, cors, 'rag');
  if (denied) return denied;
  if (Number(request.headers.get('Content-Length')) > 128 * 1024) {
    return json({ error: 'El mensaje es demasiado grande.' }, 413, cors);
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'El cuerpo debe ser JSON.' }, 400, cors);
  }
  const result = validateAsk(body);
  if (result.error) return json({ error: result.error }, 400, cors);
  try {
    const answer = await ask(env, result.payload);
    return json(answer, 200, cors);
  } catch (err) {
    console.error('RAG: error de consulta', err.name, err.code ?? err.status ?? '');
    return json({ error: 'No pude consultar el asistente en este momento. Intenta de nuevo en unos minutos.' }, 503, cors);
  }
}

const localDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Mexico_City' });

export async function ask(env, { question, history }, today = localDate.format(new Date())) {
  const hello = greeting(question);
  if (hello) return { answer: hello, sources: [] };
  let ids = orderIds(question);
  if (!ids.length) ids = followUpIds(question, history);
  if (ids.length) return answerOrders(env.RAG_DB, ids, today);

  const query = await standalone(env, question, history);
  ids = orderIds(query);
  if (ids.length) return answerOrders(env.RAG_DB, ids, today);
  if (/\b(mi pedido|mi orden|rastrea\w* (?:el|un) pedido|estado del pedido)\b/.test(normalize(query))) {
    return { answer: '¿Cuál es el número de pedido que quieres consultar?', sources: [] };
  }
  const sales = await answerSales(env, query, today);
  return sales ?? answerDocs(env, query);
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
