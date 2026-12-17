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

La página `/rag/` del portafolio ([`frontend/rag/`](frontend/rag/index.html), [`frontend/src/features/rag/`](frontend/src/features/rag/RagApp.vue)) usa el RAG de DataOps, que vive en su propio proyecto (`Desktop\RAG proyect`) y corre en la misma computadora que Zeth IA:

```text
navegador ──► zethalvarezh.com/api/rag            (nexo-worker, src/rag.js)
          ──► nexo-api.zethalvarezh.com/rag/*     (mismo túnel y misma llave de Cloudflare Access que Zeth IA)
          ──► FastAPI en 127.0.0.1:8100           (tarea programada "DataOps RAG - API")
          ──► PostgreSQL + pgvector (Docker) y Ollama (nemotron-3.5-bolt:e4b + embeddinggemma)
```

- **Túnel:** `%USERPROFILE%\.cloudflared\config.yml` tiene una regla `path: ^/rag(/|$)` hacia `http://localhost:8100` antes de la regla de Ollama. Después de cambiarla hay que reiniciar la tarea "Nexo - tunel Cloudflare" (y revisar que no quede un `cloudflared.exe` viejo corriendo).
- **API:** la arranca `scripts\start-api.ps1` del proyecto del RAG al iniciar sesión; logs en `logs\api.log` de ese proyecto. `GET /rag/ready` revisa la base de datos y los modelos.
- **Estado:** `GET /api/rag/status` responde `{ "online": true | false }`. Sin la compu no hay respaldo en la nube (las respuestas dependen de su base de datos): el chat muestra "Dormido".
- **Modelo:** usa el mismo Nemotron que Zeth IA porque la GPU (8 GB) solo tiene espacio para un modelo cargado.
