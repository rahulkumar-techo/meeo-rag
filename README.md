# Meeo RAG Architecture (Fastify + TypeScript)

> Production-grade, modular Retrieval-Augmented Generation (RAG) backend with strict separation between **Data Ingestion** and **Query Retrieval** pipelines.

---

## System Architecture Diagram

```mermaid
flowchart TD
    subgraph Client["Client Applications"]
        Admin[Data Admin / Ingestion Source]
        User[End User]
    end

    subgraph IngestionPipeline["1. Ingestion Pipeline (src/ingestion/)"]
        DocInput["Documents / Raw Text"]
        Chunker["Chunker (src/ingestion/chunker.ts)\nWindow: 500 chars | Overlap: 50 chars"]
        Batcher["Batch Processor (src/ingestion/pipeline.ts)\nBatches of 10"]
        EmbedAPI1["Gemini Embeddings\n(gemini-embedding-2)"]
    end

    subgraph Storage["Storage Layer (src/database/)"]
        PGVector[("PostgreSQL + pgvector\nTable: rag_documents\nIndex: HNSW Cosine Index")]
    end

    subgraph RetrievalPipeline["2. Retrieval Pipeline (src/retrieval/)"]
        UserQuery["User Query"]
        EmbedAPI2["Gemini Embeddings\n(Query Vector)"]
        SimilaritySearch["Vector Search (src/retrieval/search.ts)\nORDER BY embedding <=> query_vector LIMIT k"]
        LLMGen["NLP Generator (src/ai/gemini.ts)\nGemini Flash (Grounding Context)"]
        FinalAnswer["Synthesized Answer + Sources"]
    end

    Admin -->|POST /api/v1/ingest| DocInput
    DocInput --> Chunker
    Chunker --> Batcher
    Batcher --> EmbedAPI1
    EmbedAPI1 -->|Bulk Vector Insert| PGVector

    User -->|POST /api/v1/chat| UserQuery
    UserQuery --> EmbedAPI2
    EmbedAPI2 --> SimilaritySearch
    PGVector -.->|Top-K Matching Chunks| SimilaritySearch
    SimilaritySearch -->|Retrieved Context + Query| LLMGen
    LLMGen --> FinalAnswer
    FinalAnswer --> User
```

---

## Modular Architecture & Directory Structure

```text
meeo-rag/
├── AGENTS.md                 # Architectural rules & AI Agent guidelines
├── src/
│   ├── config/
│   │   └── env.ts            # Centralized environment variables
│   ├── types/
│   │   └── index.ts          # Strongly typed interfaces (DTOs)
│   ├── database/
│   │   ├── client.ts         # PostgreSQL pg.Pool connection
│   │   └── schema.ts         # Table & pgvector / array setup
│   ├── modules/              # Pluggable feature modules
│   │   └── rag/              # Self-contained RAG Module
│   │       ├── ai/
│   │       │   └── gemini.ts # Embeddings (gemini-embedding-2) & NLP (Gemini Flash)
│   │       ├── ingestion/
│   │       │   ├── chunker.ts# Text chunking with sliding window
│   │       │   └── pipeline.ts# Batch chunk ingestion
│   │       ├── retrieval/
│   │       │   ├── search.ts # Cosine similarity search
│   │       │   └── pipeline.ts# Retrieval + Gemini NLP synthesis
│   │       ├── router.ts     # RAG Fastify endpoints (/ingest, /chat)
│   │       └── index.ts      # Public module interface
│   │   # Future modules (e.g., modules/analytics/) can be added here
│   ├── routes/
│   │   ├── health.ts         # Health probe
│   │   └── client.ts         # Test client server
│   ├── seed/
│   │   └── data.seed.ts      # Product catalog seed data
│   ├── scripts/
│   │   ├── seed.ts           # Standalone CLI ingestion script
│   │   └── testRag.ts        # E2E test script
│   ├── app.ts                # Fastify application factory
│   └── server.ts             # App bootstrap and database initialization
├── client/
│   └── index.mustache        # Clean ChatGPT-style test client
├── tests/
│   ├── health.test.ts        # Fastify endpoint tests
│   └── chunker.test.ts       # Chunker logic unit tests
├── .env                      # Environment secrets (preserved intact)
├── tsconfig.json             # TypeScript compiler settings
├── package.json              # NPM manifest
└── README.md                 # System overview and guide
```

---

## Quickstart

### 1. Install Dependencies
```bash
npm install
```

### 2. Seed Initial Documents (CLI)
```bash
npm run seed
```

### 3. Start Development Server (Auto-Reload)
```bash
npm run dev
```
Server runs at `http://localhost:8000`.

### 4. Run Automated Tests
```bash
npm test
```

### 5. Build for Production
```bash
npm run build
npm start
```

---

## API Reference

### 1. Data Ingestion Pipeline
* **Endpoint:** `POST /api/v1/ingest`
* **Description:** Breaks input text/documents into overlapping chunks, computes 3072-dimension vectors in batches, and inserts into PostgreSQL.
* **Payload Example:**
  ```json
  {
    "documents": [
      {
        "content": "Full document or file content to be chunked and indexed...",
        "metadata": { "source": "product-specs.pdf", "category": "manual" }
      }
    ]
  }
  ```
* **Response Example:**
  ```json
  {
    "success": true,
    "chunksIngested": 4,
    "message": "Successfully chunked and ingested 4 vector chunk(s)."
  }
  ```

---

### 2. Retrieval & Chat Pipeline
* **Endpoint:** `POST /api/v1/chat`
* **Description:** Embeds user query, retrieves top-$k$ nearest neighbors from PostgreSQL via pgvector, and uses Gemini LLM to synthesize an accurate natural language answer grounded in the retrieved context.
* **Payload Example:**
  ```json
  {
    "query": "How does the ingestion pipeline work?",
    "top_k": 3
  }
  ```
* **Response Example:**
  ```json
  {
    "query": "How does the ingestion pipeline work?",
    "answer": "The ingestion pipeline chunks long documents into 500-character windows with 50-character overlap, generates embeddings in batches of 10 using Gemini, and stores them in PostgreSQL with pgvector.",
    "sources": [
      {
        "id": 1,
        "content": "The ingestion pipeline chunks long documents...",
        "metadata": { "source": "docs/ingestion.md", "chunkIndex": 0 },
        "score": 0.9412
      }
    ]
  }
  ```

---

### 3. System Health Probe
* **Endpoint:** `GET /health` or `GET /api/v1/health`
* **Response:**
  ```json
  { "status": "ok", "timestamp": "2026-10-19T14:00:00.000Z" }
  ```
