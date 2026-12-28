-- Datos de demostración. Precios enteros en centavos de MXN, sin IVA.
CREATE TABLE orders (
  order_id INTEGER PRIMARY KEY,
  customer TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('pendiente','en_preparacion','enviado','entregado','cancelado')),
  created_at TEXT NOT NULL,
  estimated_delivery TEXT,
  carrier TEXT
) STRICT;

CREATE TABLE products (
  product_id INTEGER PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL CHECK(category IN ('Cómputo','Accesorios','Mobiliario')),
  price_cents INTEGER NOT NULL CHECK(price_cents > 0)
) STRICT;

CREATE TABLE sales (
  sale_id INTEGER PRIMARY KEY,
  sale_date TEXT NOT NULL,
  product_id INTEGER NOT NULL REFERENCES products(product_id),
  quantity INTEGER NOT NULL CHECK(quantity > 0),
  price_cents INTEGER NOT NULL CHECK(price_cents > 0),
  status TEXT NOT NULL CHECK(status IN ('completada','cancelada'))
) STRICT;
CREATE INDEX sales_sale_date_idx ON sales(sale_date);

INSERT INTO orders VALUES
  (1001, 'Comercial del Norte', 'entregado', '2026-11-20', '2026-11-25', 'Transportes Ruta 5'),
  (1002, 'Distribuidora Sur', 'enviado', '2026-11-27', '2026-12-03', 'Transportes Ruta 5'),
  (1003, 'Tienda Centro', 'pendiente', '2026-11-24', '2026-11-29', NULL);

INSERT INTO products VALUES
  (1, 'Laptop Pro 14', 'Cómputo', 2499900),
  (2, 'Monitor 27 pulgadas', 'Cómputo', 649900),
  (3, 'Teclado mecánico', 'Accesorios', 189900),
  (4, 'Mouse inalámbrico', 'Accesorios', 59900),
  (5, 'Silla ergonómica', 'Mobiliario', 799900),
  (6, 'Escritorio ajustable', 'Mobiliario', 1149900);

-- Equivalente a generate_series con ordinalidad de la demo PostgreSQL.
WITH RECURSIVE days(i, day) AS (
  VALUES(1, '2025-12-01')
  UNION ALL SELECT i + 1, date(day, '+1 day') FROM days WHERE day < '2026-11-30'
), slots(n) AS (VALUES(1),(2),(3))
INSERT INTO sales
SELECT (i - 1) * 3 + n, day, p.product_id,
       1 + (i + n * 5) % 4 + CASE WHEN strftime('%m',day) = '11' THEN 2 ELSE 0 END,
       p.price_cents,
       CASE WHEN (i * 3 + n) % 13 = 0 THEN 'cancelada' ELSE 'completada' END
FROM days CROSS JOIN slots
JOIN products p ON p.product_id = 1 + (i * 7 + n * 3) % 6
WHERE (i + n) % (CASE WHEN strftime('%m',day) = '03' THEN 2 ELSE 4 END) <> 0;
