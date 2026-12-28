const reference = /\b(?:pedidos?|[oó]rden(?:es)?)\s*(?:n[uú]mero|n[oº°]\.?)?\s*[:#]?\s*(\d{1,9}(?:\s*(?:,|y)\s*#?\d{1,9})*)\b/gi;
const orderSource = 'pedidos (base de datos)';

export function orderIds(question) {
  const ids = new Set();
  for (const match of question.matchAll(reference)) {
    for (const id of match[1].match(/\d+/g)) ids.add(Number(id));
  }
  return [...ids].slice(0, 5);
}

// Un número aislado solo es un pedido si el diálogo lo establece.
export function followUpIds(question, history) {
  const last = history.at(-1);
  if (last?.role !== 'assistant' || !/\b(?:pedido|orden)/i.test(last.content)) return [];
  const number = /^(?:(?:gracias|cierto|perd[oó]n)[,\s]+)?[¿\s]*(?:y\s+)?(?:es\s+)?(?:el\s+)?(?:n[uú]mero\s*)?#?(\d{1,9})[.?!\s]*$/i.exec(question);
  if (number) return [Number(number[1])];
  if (/^[¿\s]*(?:y\s+)?(?:qu[eé] hago|puedo (?:cancelarlo|modificarlo)|est[aá] retrasado|cu[aá]ndo llega)[?!. ]*$/i.test(question)) {
    return orderIds(last.content);
  }
  return [];
}

// Reglas de order_management.md. SQL y código resuelven fechas y acciones, sin delegarlas al modelo.
function describe(order, today) {
  const { order_id: id, status, customer, carrier, estimated_delivery: eta } = order;
  const editable = ['pendiente', 'en_preparacion'].includes(status);
  const delayed = eta && eta < today && !['entregado', 'cancelado'].includes(status);
  const text = [
    `**Pedido ${id}** · ${customer}\nEstado: **${status.replace('_', ' ')}**${delayed ? ' (retrasado)' : ''}.`,
    `Registro: ${order.created_at}. Entrega estimada: ${eta || 'sin fecha'}.`,
  ];
  if (carrier) text.push(`Paquetería: ${carrier}.`);
  if (delayed) {
    text.push(editable
      ? `Notifica al equipo de Operaciones de almacén con el número de pedido ${id}.`
      : `Contacta a la paquetería con el número de pedido ${id} para confirmar la nueva fecha de entrega.`);
  }
  text.push(editable
    ? 'Puedes solicitar cambios o cancelación al equipo de Operaciones de almacén.'
    : 'Ya no admite cambios ni cancelación.');
  return text.join(' ');
}

export async function answerOrders(db, ids, today) {
  const params = ids.map(() => '?').join(',');
  const { results } = await db.prepare(`SELECT order_id, customer, status, created_at, estimated_delivery, carrier
    FROM orders WHERE order_id IN (${params})`).bind(...ids).all();
  const orders = new Map(results.map(order => [order.order_id, order]));
  return {
    answer: ids.map(id => orders.has(id) ? describe(orders.get(id), today)
      : `No existe ningún pedido con el número ${id}. Verifica el número e intenta de nuevo.`).join('\n\n'),
    sources: results.length ? [orderSource, 'order_management.md'] : [orderSource],
  };
}
