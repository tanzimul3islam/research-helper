# Research Helper

A personal research paper assistant that helps you manage, search, and chat with academic papers. Upload PDFs or fetch papers from ArXiv, then ask questions about them using RAG-based AI.

## Features

- **Paper Management** — Upload PDFs or fetch from ArXiv by URL/ID
- **Automatic PDF Parsing** — Extracts title, authors, sections, figures, tables, code blocks, and references
- **Semantic Search (RAG)** — Ask questions about your papers; the app retrieves the most relevant sections and answers via GPT-4o-mini
- **AI Extraction** — Automatically extracts structured insights (summary, problem, solution, findings, limitations) from any paper
- **Projects** — Group papers into named projects and chat across all papers in a project
- **Per-Paper Notes** — Write and organize markdown notes with optional section headings
- **Chat Sessions** — Multi-session chat history per paper or project with streaming responses
- **Figure Display** — Extracted figures from PDFs shown inline in chat results

## Built With

| Layer | Technology |
|---|---|
| Framework | [Next.js 16](https://nextjs.org/) (App Router, React 19, TypeScript) |
| Styling | [Tailwind CSS 4](https://tailwindcss.com/) with Nord theme |
| Database | SQLite via [better-sqlite3](https://github.com/WiseLibs/better-sqlite3) |
| AI / Embeddings | [OpenAI API](https://platform.openai.com/) (gpt-4o-mini, text-embedding-3-small) |
| PDF Parsing | Python + [pymupdf](https://pymupdf.readthedocs.io/) |
| Animations | [Framer Motion](https://motion.dev/) |
| Icons | [Lucide React](https://lucide.dev/) |
| Components | React Markdown, remark-gfm, react-syntax-highlighter |

## Prerequisites

- **Node.js** >= 18
- **Python 3** with `pip`
- An **OpenAI API key**

## Setup

```bash
# 1. Clone the repo
git clone <repo-url>
cd research-helper

# 2. Set up environment
cp env.example .env
# Add your OPENAI_API_KEY to .env

# 3. Install Node.js dependencies
npm install

# 4. Set up Python virtual environment
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
deactivate
```

## Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

The database (`data/research-helper.db`) and upload directories are created automatically on first use.

### Production

```bash
npm run build
npm start
```

## Project Structure

```
app/          — Next.js App Router: pages, API routes, layout, global styles
components/   — React components: chat, notes, upload, UI primitives
lib/          — Server logic: database, embedding, chunking, vector search, OpenAI client
scripts/      — Python PDF parser (pymupdf)
uploads/      — Uploaded PDF files
data/         — SQLite database + extracted figure images
```

## API Overview

| Endpoint | Purpose |
|---|---|
| `POST /api/parse` | Upload PDF or fetch from ArXiv — parse, chunk, embed |
| `GET /api/papers` | List all papers |
| `GET/DELETE /api/papers/[id]` | Get or delete a paper |
| `POST /api/chat` | Ask a question (RAG) — streaming response |
| `GET /api/extract/[id]` | Extract structured insights from a paper |
| `GET/POST /api/projects` | List / create projects |
| `GET/PATCH/DELETE /api/projects/[id]` | Project CRUD |
| `POST/DELETE /api/projects/[id]/papers` | Add / remove papers in a project |
| `GET/POST /api/sessions` | List / create chat sessions |
| `GET/PATCH/DELETE /api/sessions/[id]` | Session CRUD |
| `GET/POST/DELETE /api/notes` | Per-paper notes |
| `GET /api/figures/[...path]` | Serve extracted figure images |
