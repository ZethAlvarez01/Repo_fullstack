// Tarea de mantenimiento fuera del Worker público. Wrangler administra las credenciales.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, unlinkSync } from 'node:fs';
import { EMBEDDING_MODEL, vectors } from '../src/rag/embedding.js';
import { loadChunks } from './chunks.js';

function wrangler(...args) {
  return execFileSync(process.execPath, ['node_modules/wrangler/bin/wrangler.js', ...args], {
    encoding: 'utf8', env: { ...process.env, WRANGLER_HIDE_BANNER: 'true' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
}

const account = process.env.CLOUDFLARE_ACCOUNT_ID || singleAccount();
function singleAccount() {
  const { accounts } = JSON.parse(wrangler('whoami', '--json'));
  if (accounts?.length !== 1) throw new Error('Define CLOUDFLARE_ACCOUNT_ID.');
  return accounts[0].id;
}
const { token } = JSON.parse(wrangler('auth', 'token', '--json'));
if (!token || !/^[a-f0-9]{32}$/.test(account)) throw new Error('Revisa la sesión de Wrangler.');
const url = `https://api.cloudflare.com/client/v4/accounts/${account}/ai/run/${EMBEDDING_MODEL}`;
const chunks = loadChunks();
const records = [];
for (let i = 0; i < chunks.length; i += 8) {
  const batch = chunks.slice(i, i + 8);
  const response = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ input: batch.map(c => c.input) }),
    signal: AbortSignal.timeout(45000),
  });
  const data = await response.json();
  if (!response.ok || !data.success) throw new Error(`Workers AI ${response.status}: ${data.errors?.[0]?.message}`);
  const values = vectors(data.result, batch.length);
  batch.forEach(({ id, metadata }, j) => records.push(JSON.stringify({ id, metadata, values: values[j] })));
}
if (!records.length) throw new Error('No se encontraron documentos.');
mkdirSync('.wrangler', { recursive: true });
const file = `.wrangler/dataops-${process.pid}.ndjson`;
writeFileSync(file, records.join('\n') + '\n');
try {
  console.log(`${records.length} fragmentos generados con ${EMBEDDING_MODEL}`);
  console.log(wrangler('vectorize', 'upsert', 'dataops-rag-v1', '--file', file));
} finally {
  unlinkSync(file);
}
