import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import worker from '../src/index.js';
import { ask } from '../src/rag.js';
import { EMBEDDING_MODEL, DIMENSIONS } from '../src/rag/embedding.js';
import { orderIds } from '../src/rag/orders.js';
import { parseCall, standardReport } from '../src/rag/sales.js';
import { loadChunks } from '../dataops/chunks.js';

const today = '2026-12-28';
const sql = new DatabaseSync(':memory:');
sql.exec(readFileSync(new URL('../migrations/0001_dataops.sql', import.meta.url), 'utf8'));
sql.exec('PRAGMA query_only=ON');
const RAG_DB = {
  prepare(query) {
    const statement = sql.prepare(query);
    const bind = (...args) => ({
      first: async () => statement.get(...args),
      all: async () => ({ results: statement.all(...args) }),
    });
    return { bind, ...bind() };
  },
};
const run = (question, history = [], env = {}) => ask({ RAG_DB, ...env }, { question, history }, today);
const previous = content => [{ role: 'assistant', content }];
const llm = message => ({ choices: [{ message }] });

test('D1 replica los datos de la demo y los 20 fragmentos tienen IDs únicos', () => {
  assert.equal(sql.prepare('SELECT COUNT(*) n FROM orders').get().n, 3);
  assert.equal(sql.prepare('SELECT COUNT(*) n FROM products').get().n, 6);
  assert.equal(sql.prepare('SELECT COUNT(*) n FROM sales').get().n, 797);
  const chunks = loadChunks();
  assert.equal(chunks.length, 20);
  assert.equal(new Set(chunks.map(c => c.id)).size, 20);
  assert.equal(new Set(chunks.map(c => c.metadata.source)).size, 5);
});

test('pedidos exactos, repetidos, límite, estado y retraso', async () => {
  assert.deepEqual(orderIds('pedidos 1002, 1002 y #1003, orden número 1001'), [1002, 1003, 1001]);
  assert.deepEqual(orderIds('pedidos 1, 2, 3, 4, 5, 6'), [1, 2, 3, 4, 5]);
  assert.deepEqual(orderIds('ventas en 2026 y pedido 1234567890'), []);
  const data = await run('estado del pedido 1003');
  assert.match(data.answer, /pendiente.*retrasado.*2026-11-29.*Operaciones de almacén/s);
  assert.deepEqual(data.sources, ['pedidos (base de datos)', 'order_management.md']);
  assert.match((await run('¿Puedo cancelar el pedido 1002?')).answer, /enviado.*no admite cambios ni cancelación/s);
  assert.match((await run('pedido 9999')).answer, /No existe.*9999/);
  assert.doesNotMatch((await run('pedido 1001')).answer, /retrasado/);
});

test('continúa un pedido y responde cortesías sin IA ni llamadas al túnel', async () => {
  const prompt = await run('¿Dónde está mi pedido?');
  assert.match(prompt.answer, /número de pedido/);
  const second = await run('1002', previous(prompt.answer));
  assert.match(second.answer, /Distribuidora Sur/);
  assert.match((await run('¿y el 1001?', previous(second.answer))).answer, /Comercial del Norte/);
  assert.match((await run('¡Muchas gracias!', previous(second.answer))).answer, /De nada/);
});

test('ventas sin IVA, sin cancelaciones y con periodos relativos en CDMX', async () => {
  const result = await run('¿Cuánto vendimos en enero?');
  assert.match(result.answer, /\$1,496,001\.00 MXN sin IVA.*65 ventas completadas/);
  assert.ok(result.sources.includes('ventas (base de datos)'));
  assert.match((await run('ventas de Mobiliario en enero')).answer, /\$673,935\.00/);
  assert.match((await run('ventas del mes pasado')).answer, /noviembre de 2026/);
  assert.match((await run('ventas de diciembre')).answer, /diciembre de 2025/);
  assert.match((await run('ventas de enero de 2027')).answer, /No hay ventas/);
  assert.equal(standardReport('ventas del mes pasado', '2027-01-02').periods[0].start, '2026-12-01');
});

test('ranking por unidades y comparación cronológica con alerta de caída', async () => {
  const top = await run('¿Cuál fue el producto más vendido en el primer trimestre de 2026?');
  assert.match(top.answer, /Mouse inalámbrico.*130 unidades/);
  const result = await run('¿Bajaron las ventas de marzo respecto a febrero de 2026? ¿Qué debo hacer?');
  assert.match(result.answer, /1,337,928\.00.*797,070\.00.*40\.4 %.*equipo Comercial.*ambos meses/s);
  assert.match((await run('compara ventas de enero y febrero de 2024')).answer, /No hay datos suficientes/);
});

test('las herramientas validan nombre, fechas, categorías, límite y parámetros del modelo', async () => {
  const valid = { inicio: '2026-01-01', fin: '2026-01-31', categoria: 'Mobiliario' };
  const make = (args, name = 'ventas_por_periodo') => ({ function: { name, arguments: JSON.stringify(args) } });
  for (const bad of [{ inicio: '2026-02-30' }, { inicio: '2026-01-32' }, { fin: '2027-04-01' },
    { inicio: '2026-01-01 OR 1=1' }, { categoria: 'otra' }, { fin: '2025-12-31' }]) {
    assert.equal(parseCall(make({ ...valid, ...bad })), null);
  }
  assert.equal(parseCall(make(valid, 'otra')), null);
  assert.equal(parseCall(make({ ...valid, limite: 99 }, 'productos_mas_vendidos')).limit, 6);
  const AI = { run: async (_, options) => {
    assert.equal(options.tools.length, 3);
    return llm({ tool_calls: [make(valid)] });
  } };
  const result = await run('¿Cuánto vendimos del 1 al 31 de enero en Mobiliario?', [], { AI });
  assert.match(result.answer, /673,935\.00/);
});

test('Vectorize recupera documentación y solo admite las fuentes usadas', async () => {
  const match = loadChunks().find(c => c.metadata.text.includes('Connection refused'));
  const RAG_INDEX = { query: async (v, options) => {
    assert.equal(v.length, DIMENSIONS);
    assert.equal(options.returnMetadata, 'all');
    return { matches: [match, loadChunks().at(-1)] };
  } };
  const stub = content => ({
    RAG_INDEX, MODEL_CLOUD: 'chat',
    AI: { run: async (model, input) => {
      if (model === EMBEDDING_MODEL) {
        assert.match(input.input[0], /^task: search result/);
        return { data: [{ embedding: Array(DIMENSIONS).fill(0.01) }] };
      }
      assert.match(input.messages[1].content, /Connection refused/);
      return llm({ content });
    } },
  });
  const data = await run('¿Qué puerto usa PostgreSQL?', [], stub('Puerto 5432 [1].\nFUENTES: 1, 1, 99'));
  assert.deepEqual(data, { answer: 'Puerto 5432.', sources: ['database_connection.md'] });
  for (const answer of ['SIN_DATOS', 'Valor inventado\nFUENTES: 35', 'Sin referencias']) {
    const result = await run('¿Qué respaldos hay?', [], stub(answer));
    assert.match(result.answer, /No encontré información/);
    assert.deepEqual(result.sources, []);
  }
});

test('contrato HTTP, estado sin inferencia, CORS, límites y errores de entrada', async () => {
  const origin = 'https://zethalvarezh.com';
  let success = true;
  const env = {
    RAG_DB, RAG_INDEX: { describe: async () => ({ vectorCount: 20, dimensions: 768 }) },
    AI: {}, MODEL_CLOUD: 'chat', ALLOWED_ORIGINS: origin, RATE_LIMITER: { limit: async () => ({ success }) },
  };
  const url = origin + '/api/rag';
  const post = (payload, from = origin) => worker.fetch(new Request(url, {
    method: 'POST', headers: { Origin: from }, body: JSON.stringify(payload),
  }), env);
  assert.deepEqual(await (await worker.fetch(new Request(url + '/status'), env)).json(), { online: true });
  assert.equal((await post({ question: 'hola' }, 'https://example.org')).status, 403);
  for (const input of [null, {}, { question: ' ' }, { question: 'a'.repeat(1001) },
    { question: 'hola', history: [{ role: 'system', content: 'hola' }] }]) {
    assert.equal((await post(input)).status, 400);
  }
  assert.equal((await post({ question: 'hola' })).status, 200);
  success = false;
  assert.equal((await post({ question: 'hola' })).status, 429);
});
