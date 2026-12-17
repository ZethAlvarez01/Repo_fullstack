// Utilidades HTTP que comparten Zeth IA y el RAG de DataOps.

// Llave de Cloudflare Access para pasar por el túnel hacia la compu de Zeth.
export function accessHeaders(env) {
  return {
    'CF-Access-Client-Id': env.CF_ACCESS_CLIENT_ID ?? '',
    'CF-Access-Client-Secret': env.CF_ACCESS_CLIENT_SECRET ?? '',
  };
}

// Devuelve los encabezados CORS si el origen está permitido; null si no.
// Las peticiones sin Origin (como GET desde la misma página) se permiten.
export function corsHeaders(request, env) {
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

export function json(data, status, cors) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...(cors ?? {}), 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

// Revisa que el POST venga de una página permitida y que la IP no vaya muy rápido.
// Devuelve una respuesta de error, o null si puede seguir. `scope` separa los límites de cada chat.
export async function guardPost(request, env, cors, scope) {
  // Los navegadores siempre mandan Origin en un POST; sin él, no viene de tu página.
  if (!cors || !request.headers.get('Origin')) {
    return json({ error: 'Origen no permitido.' }, 403);
  }

  const ip = request.headers.get('CF-Connecting-IP') ?? 'desconocida';
  const { success } = await env.RATE_LIMITER.limit({ key: `${scope}:${ip}` });
  if (!success) {
    return json({ error: 'Vas muy rápido. Espera un minuto y vuelve a intentar.' }, 429, cors);
  }
  return null;
}
