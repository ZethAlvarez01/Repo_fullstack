export const EMBEDDING_MODEL = '@cf/google/embeddinggemma-2';
export const DIMENSIONS = 768;

export function vectors(result, count) {
  const rows = result?.data?.map(row => row.embedding);
  if (rows?.length !== count || rows.some(v => v?.length !== DIMENSIONS || !v.every(Number.isFinite))) {
    throw new Error('Respuesta de embeddings inválida');
  }
  return rows;
}

export async function retrieve(env, question) {
  const result = await env.AI.run(EMBEDDING_MODEL, { input: [`task: search result | query: ${question}`] });
  const [vector] = vectors(result, 1);
  const { matches } = await env.RAG_INDEX.query(vector, { topK: 6, returnMetadata: 'all' });
  const docs = matches.map(m => m.metadata).filter(m => m?.source && m.text);
  if (!docs.length) throw new Error('Índice sin documentos');
  return docs;
}
