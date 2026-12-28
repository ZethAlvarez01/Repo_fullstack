# Mi Proyecto

Monorepo con una interfaz Vue 3/Vite y una API FastAPI conectada a MongoDB.

## Estructura

```text
mi-proyecto/
├── frontend/       # Aplicacion Vue + Vite
├── backend/        # API FastAPI
├── .gitignore
└── README.md
```

## Requisitos

- Node.js 20 o superior
- Python 3.10 o superior
- Una base de datos MongoDB

## Frontend

```bash
cd frontend
npm install
npm run dev
```

La aplicacion queda disponible en la URL que muestre Vite (normalmente `http://localhost:5173`). Para generar la version de produccion usa `npm run build`.

## Backend

Desde la raiz del repositorio:

```bash
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
uvicorn app.main:app --reload
```

Completa `backend/.env` con los datos reales de MongoDB. El archivo contiene secretos y esta excluido de Git. La API se ejecuta normalmente en `http://localhost:8000`; puedes revisar su estado en `GET /health` y la documentacion interactiva en `/docs`.

## Subir a GitHub

```bash
git init
git add .
git commit -m "Initial monorepo structure"
```

Antes de publicar, confirma que `backend/.env`, `backend/.venv/` y `frontend/node_modules/` no aparezcan en `git status`.

## Asistente DataOps (RAG)

La [demo del portafolio](https://zethalvarezh.com/rag/) funciona en Cloudflare. El [chat Vue](frontend/src/features/rag/RagApp.vue) envía la pregunta y como máximo los últimos seis mensajes. El [Worker](nexo-worker/src/rag.js) devuelve `{ answer, sources }`. No guarda la conversación.

```text
Cloudflare Pages /rag/  →  nexo-worker /api/rag
                            ├─ Workers AI (EmbeddingGemma 2) → Vectorize → Gemma 4
                            └─ D1 (pedidos, productos y ventas)
```

- **Documentación.** [Cinco guías ficticias](nexo-worker/dataops/docs) generan 20 fragmentos de 768 dimensiones. Se consultan seis coincidencias con sus textos y se comprueban los identificadores de las fuentes citadas. Cuando faltan evidencias se devuelve una respuesta sin fuentes.
- **Pedidos y ventas.** D1 contiene los pedidos 1001 a 1003, seis productos y 797 ventas de diciembre de 2025 a noviembre de 2026. El código resuelve los pedidos y periodos habituales. Gemma puede elegir herramientas para consultas de ventas más complejas. Las consultas SQL están predefinidas, usan parámetros y son de lectura. Los precios se guardan en centavos de MXN.
- **Estado.** `GET /api/rag/status` comprueba las tablas, el índice y la configuración de IA sin consumir inferencias. Una cuota de IA agotada o un fallo del modelo pueden afectar las preguntas que necesitan inferencia aunque el estado sea positivo. Las consultas directas a D1 siguen siendo independientes.
- **Versión local.** El proyecto separado `Desktop\RAG proyect` conserva FastAPI, PostgreSQL con pgvector y Ollama. La demo no se conecta a la computadora. Las dos copias de los datos son independientes y no se sincronizan. Zeth IA en `/api/nexo` sigue usando su configuración de túnel y respaldo.

### Desarrollo y despliegue

Desde `nexo-worker` con Node.js 24 y una sesión de Wrangler en la cuenta del portafolio.

```sh
npm ci
npm test
npx wrangler d1 migrations apply dataops-rag --local
npm run dev
```

Las pruebas automatizadas usan SQLite en memoria y dobles de IA y búsqueda. En `wrangler dev` D1 es local, pero Vectorize y Workers AI son remotos y consumen cuota. El proxy de Vite apunta a la demo publicada.

```sh
# Aplicar las migraciones pendientes cuando cambie D1.
npx wrangler d1 migrations apply dataops-rag --remote

# Regenerar los vectores al cambiar las guías. No se publican rutas de escritura.
npm run rag:index
npx wrangler vectorize info dataops-rag-v1

# Publicar el Worker una vez que Vectorize haya procesado la mutación.
npm run deploy
```

La indexación hace `upsert` con IDs por archivo y posición. Si se eliminan o renombran guías, o disminuye el número de fragmentos, retirar los IDs obsoletos del índice antes de publicar. Si cambia el modelo de embeddings, crear y poblar otro índice compatible antes de cambiar el binding. La página se compila con `npm run build` desde `frontend` y Cloudflare Pages publica los cambios de `main`.
