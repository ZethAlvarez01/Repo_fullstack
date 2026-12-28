import { chat, normalize } from './chat.js';

const months = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
const quarters = ['primer', 'segundo', 'tercer', 'cuarto'];
const categories = ['Cómputo', 'Accesorios', 'Mobiliario'];
const salesSource = 'ventas (base de datos)';
const dateParam = { type: 'string', description: 'Fecha inclusiva YYYY-MM-DD' };
const categoryParam = { type: 'string', enum: categories, description: 'Omitir para todas las categorías.' };

function tool(name, description, properties, required) {
  return { type: 'function', function: { name, description, parameters: { type: 'object', properties, required } } };
}
const tools = [
  tool('ventas_por_periodo', 'Montos, ventas completadas, canceladas y unidades vendidas.',
    { inicio: dateParam, fin: dateParam, categoria: categoryParam }, ['inicio', 'fin']),
  tool('productos_mas_vendidos', 'Productos más vendidos por unidades. Para un solo producto, limite=1.',
    { inicio: dateParam, fin: dateParam, categoria: categoryParam, limite: { type: 'integer', minimum: 1, maximum: 6 } },
    ['inicio', 'fin']),
  tool('comparar_periodos', 'Variación de ventas entre periodos. A es el anterior y B el posterior.',
    { inicio_a: dateParam, fin_a: dateParam, inicio_b: dateParam, fin_b: dateParam, categoria: categoryParam },
    ['inicio_a', 'fin_a', 'inicio_b', 'fin_b']),
];

function iso(year, month, day) {
  return new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10);
}

export function calendar(today) {
  const [year, month] = today.split('-').map(Number);
  const previous = iso(year, month - 1, 1);
  const periods = [`mes pasado: ${previous} a ${iso(year, month, 0)}`];
  months.forEach((name, i) => {
    const y = i + 1 >= month ? year - 1 : year;
    periods.push(`${name}: ${iso(y, i + 1, 1)} a ${iso(y, i + 2, 0)}`);
  });
  quarters.forEach((name, i) => {
    periods.push(`${name} trimestre: ${iso(year, i * 3 + 1, 1)} a ${iso(year, i * 3 + 4, 0)}`);
  });
  return periods.join('\n');
}

function validDate(value) {
  if (typeof value !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(value)) return false;
  return iso(...value.split('-').map(Number)) === value;
}

function period(start, end) {
  if (!validDate(start) || !validDate(end) || start > end || Date.parse(end) - Date.parse(start) > 400 * 86400000) {
    return null;
  }
  const [year, month, day] = start.split('-').map(Number);
  let label = `${start} al ${end}`;
  if (day === 1 && end === iso(year, month + 1, 0)) label = `${months[month - 1]} de ${year}`;
  if (day === 1 && month % 3 === 1 && end === iso(year, month + 3, 0)) {
    label = `${quarters[(month - 1) / 3]} trimestre de ${year}`;
  }
  const fullMonth = day === 1 && end === iso(year, month + 1, 0);
  return { start, end, label, fullMonth };
}

// Solo se admiten nombres y argumentos conocidos. Ningún texto del modelo se ejecuta como SQL.
export function parseCall(call) {
  const { name, arguments: raw } = call?.function ?? {};
  let args;
  try { args = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch { return null; }
  if (!args || !tools.some(t => t.function.name === name)) return null;
  const category = args.categoria || null;
  if (category !== null && !categories.includes(category)) return null;
  if (name === 'comparar_periodos') {
    const a = period(args.inicio_a, args.fin_a);
    const b = period(args.inicio_b, args.fin_b);
    if (!a || !b || a.start === b.start) return null;
    return { name, category, periods: a.start < b.start ? [a, b] : [b, a] };
  }
  const range = period(args.inicio, args.fin);
  if (!range) return null;
  const limit = Number.isInteger(args.limite) ? Math.min(6, Math.max(1, args.limite)) : 3;
  return { name, category, periods: [range], limit };
}

const totals = `SELECT COALESCE(SUM(s.price_cents * s.quantity) FILTER (WHERE s.status='completada'), 0) AS cents,
  COUNT(*) FILTER (WHERE s.status='completada') AS completed,
  COALESCE(SUM(s.quantity) FILTER (WHERE s.status='completada'), 0) AS units,
  COUNT(*) FILTER (WHERE s.status='cancelada') AS cancelled
  FROM sales s JOIN products p USING(product_id)
  WHERE s.sale_date BETWEEN ? AND ? AND (? IS NULL OR p.category = ?)`;
const ranking = `SELECT p.name, SUM(s.quantity) AS units, SUM(s.price_cents * s.quantity) AS cents
  FROM sales s JOIN products p USING(product_id)
  WHERE s.status='completada' AND s.sale_date BETWEEN ? AND ? AND (? IS NULL OR p.category = ?)
  GROUP BY p.product_id ORDER BY units DESC, p.name LIMIT ?`;

function money(cents) {
  return '$' + (cents / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + ' MXN';
}

export async function runReport(db, { name, periods, category, limit }) {
  const [a, b] = periods;
  const filter = category ? ` · ${category}` : '';
  const heading = `**${a.label}${filter}**`;
  const params = range => [range.start, range.end, category, category];
  const empty = 'No hay ventas registradas para ese periodo y selección.';
  if (name === 'productos_mas_vendidos') {
    const { results } = await db.prepare(ranking).bind(...params(a), limit).all();
    const rows = results.map((r, i) => `${i + 1}. ${r.name} · ${r.units} unidades · ${money(r.cents)} sin IVA`);
    return `${heading}\n${rows.join('\n') || empty}`;
  }
  const sums = await Promise.all(periods.map(range => db.prepare(totals).bind(...params(range)).first()));
  const [first, second] = sums;
  if (!b) {
    if (!first.completed && !first.cancelled) return `${heading}\n${empty}`;
    return `${heading}\nTotal vendido: **${money(first.cents)} sin IVA** en ${first.completed} ventas completadas (${first.units} unidades). ${first.cancelled} ventas canceladas excluidas del total.`;
  }
  const lines = periods.map((range, i) => {
    const row = sums[i];
    const total = row.completed || row.cancelled ? money(row.cents) : 'sin registros';
    return `${range.label}: ${total}`;
  });
  const summary = `**Ventas sin IVA${filter}**\n${lines.join('\n')}\n`;
  if (!first.cents || (!second.completed && !second.cancelled)) {
    return summary + 'No hay datos suficientes para calcular la variación.';
  }
  const change = (second.cents - first.cents) * 100 / first.cents;
  const trend = change === 0 ? 'se mantuvieron iguales' : `${change > 0 ? 'subieron' : 'bajaron'} un ${Math.abs(change).toFixed(1)} %`;
  const consecutive = a.fullMonth && b.fullMonth && Date.parse(b.start) - Date.parse(a.end) === 86400000;
  const alert = consecutive && change < -20
    ? ' Como la caída supera el 20 %, notifica al equipo Comercial y adjunta el reporte de ambos meses.' : '';
  return summary + `Las ventas ${trend}.${alert}`;
}

// Fechas inequívocas de los reportes habituales. Conserva los mismos límites y
// la misma validación que las herramientas elegidas por el modelo.
export function standardReport(text, today) {
  if (/\b(pipeline\w*|horario\w*|etl|airflow|semana\w*|diari\w*|entre|desde|hasta|excepto|sin|por (?:mes|producto|categoria)|menos vendido\w*)\b/.test(text)) return null;
  const [year, currentMonth] = today.split('-').map(Number);
  const years = text.match(/\b20\d\d\b/g) || [];
  if (years.length > 1 || /\d/.test(text.replace(/\b20\d\d\b/g, ''))) return null;
  const found = categories.filter(name => text.includes(normalize(name)));
  if (found.length > 1 || (text.includes('categoria') && !found.length)) return null;
  const categoria = found[0];
  const ranges = [];
  function addRange(y, m, length) {
    ranges.push([iso(y, m, 1), iso(y, m + length, 0)]);
  }
  if (text.includes('mes pasado')) addRange(year, currentMonth - 1, 1);
  for (const word of text.split(/[^a-z]+/)) {
    const m = months.indexOf(word) + 1;
    if (m) addRange(Number(years[0]) || (m >= currentMonth ? year - 1 : year), m, 1);
  }
  const quarter = quarters.findIndex(q => text.includes(q + ' trimestre'));
  if (quarter >= 0) addRange(Number(years[0]) || year, quarter * 3 + 1, 3);
  const ranking = /\b(productos? mas vendidos?|producto (?:que )?se vendio mas)\b/.test(text);
  const comparison = /\b(compara\w*|respecto|frente|bajaron|subieron|cayeron|cambio|variacion|contra|vs)\b/.test(text);
  const select = (name, args) => parseCall({ function: { name, arguments: { ...args, categoria } } });
  if (ranges.length === 2 && comparison && !ranking) {
    const [[inicio_a, fin_a], [inicio_b, fin_b]] = ranges;
    return select('comparar_periodos', { inicio_a, fin_a, inicio_b, fin_b });
  }
  if (ranges.length !== 1 || comparison) return null;
  const [[inicio, fin]] = ranges;
  if (ranking) return select('productos_mas_vendidos', { inicio, fin, limite: text.includes('productos') ? 3 : 1 });
  if (/\b(ventas|vendimos|vendio|ingresos|facturamos)\b/.test(text) && !/\b(producto\w*|mas|top|mejor|laptop|monitor|teclado|mouse|silla|escritorio)\b/.test(text)) {
    return select('ventas_por_periodo', { inicio, fin });
  }
  return null;
}

export async function answerSales(env, question, today) {
  const text = normalize(question);
  if (!/\b(ventas?|vend\w*|productos?|ingresos?|factura\w*|unidades|montos?|recauda\w*)\b/.test(text)) return null;
  if (!/\b(cuanto\w*|vend\w*|total\w*|compar\w*|baja\w*|subi\w*|ca[yi]\w*|variacion|ranking|top|unidades|monto\w*|trimestre|mes|ano|20\d\d)\b/.test(text)
    && !months.some(month => text.includes(month))) return null;
  const report = standardReport(text, today);
  const calls = report ? [report] : await selectTools(env, question, today);
  if (!calls.length) {
    if (/\b(vendimos|vendio|vendieron|mas vendidos?|total de ventas)\b/.test(text)) {
      return { answer: 'Indica un periodo de ventas, por ejemplo enero de 2026. La demo cubre de diciembre de 2025 a noviembre de 2026.', sources: [] };
    }
    return null;
  }
  const reports = await Promise.all(calls.map(call => runReport(env.RAG_DB, call)));
  return { answer: reports.join('\n\n'), sources: [salesSource, 'sales_reporting.md'] };
}

async function selectTools(env, question, today) {
  const instruction = `Elige las herramientas de ventas para consultar datos numéricos de ventas o productos más vendidos.
Para documentación, horarios de pipelines, definiciones o si falta el periodo, no llames a herramientas.
Si hay dos periodos y se pide un cambio, usa comparar_periodos, con el más antiguo primero.
Omite categoria salvo si se pide literalmente Cómputo, Mobiliario o Accesorios. Usa fechas inclusivas.
Hoy es ${today}. Si el usuario especifica un año respétalo, de lo contrario usa este calendario:
${calendar(today)}`;
  const message = await chat(env, instruction, question, 420, tools);
  return (message.tool_calls || []).slice(0, 4).map(parseCall).filter(Boolean);
}
