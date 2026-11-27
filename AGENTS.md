# AGENTS.md - Engineering & Architecture Guidelines

> This document outlines mandatory architecture rules, code standards, and boundaries for all developers and AI agents working on `meeo-rag`.

---

## 1. Project Overview & Modular Philosophy

`meeo-rag` is designed with a **Modular Monolith** architecture:
- Core business domains are strictly encapsulated inside **`src/modules/`**.
- The RAG domain lives entirely inside **`src/modules/rag/`**.
- Future features (such as **AI Data Analysis**, Analytics, or Recommendations) can be added as isolated modules under `src/modules/<feature-name>/` without modifying RAG code.

---

## 2. Directory Structure & Module Boundaries

```
src/
├── config/              # Global environment configuration (env.ts)
├── database/            # Shared database client, schema, and Prisma 7
├── types/               # Global TypeScript DTOs and interfaces
├── modules/             # Self-contained feature modules
│   ├── ai/              # Role-Based AI Chat & Security Domain
│   │   ├── ai.routes.ts         # Fastify route definitions (/chat, /chat/customer, /chat/seller, /chat/admin)
│   │   ├── ai.controller.ts     # Controller handling HTTP chat requests
│   │   ├── ai.service.ts        # Central AI service orchestrator
│   │   ├── authorization/       # Permission extraction & SQL retrieval policies
│   │   │   ├── permission.service.ts
│   │   │   └── retrieval-policy.service.ts
│   │   ├── rag/                 # RAG components
│   │   │   ├── retriever.service.ts
│   │   │   ├── embedding.service.ts
│   │   │   ├── context-builder.service.ts
│   │   │   └── response.service.ts
│   │   ├── chat/                # Specialized role chat pipelines
│   │   │   ├── customer-chat.service.ts
│   │   │   ├── seller-chat.service.ts
│   │   │   └── admin-chat.service.ts
│   │   └── dto/                 # Chat DTOs and Security Context
│   │       └── chat-request.dto.ts
│   └── rag/             # RAG Ingestion & Vector Storage Module
│       ├── ai/          # Gemini client (embeddings + NLP synthesis)
│       ├── ingestion/   # Document chunking, batch insertion, Prisma db-sync
│       ├── retrieval/   # Semantic vector search & query pipeline
│       ├── router.ts    # Fastify router for Ingestion (/ingest, /sync)
│       └── index.ts     # Public module exports
├── routes/              # Infrastructure routes (health.ts, client.ts)
├── seed/                # Seed datasets
├── scripts/             # Operational & test scripts (seed.ts, syncDb.ts, testRag.ts)
├── app.ts               # Fastify app factory (registers modules)
└── server.ts            # Entrypoint bootstrap
```

### 3. Role-Based Security & Retrieval Boundaries:

| Role | Access Scope | Retrieval Filter Enforcement | Disallowed / Blocked |
|---|---|---|---|
| **Customer / User** | Public catalog, prices, categories, FAQs, platform policies, own orders & profile | `scope IN ('public_catalog', 'policies', 'faqs') OR (scope IN ('profile', 'orders') AND user_id = $userId)` | Other customers' PII, private seller data, admin-only docs |
| **Seller** | Own products, inventory, pricing, assigned orders, own sales & commissions, seller guidelines | `scope IN ('public_catalog', 'seller_guidelines', 'platform_policies') OR (seller_id = $sellerId)` | Other sellers' listings/analytics, unrestricted customer PII, admin docs |
| **Admin** | Platform catalog, cross-seller metrics, platform analytics, operational reports, customer support | Filter dynamically matches assigned permissions (`analytics:read`, `orders:read`, `support:read`, etc.) | Unassigned internal domains or logs without explicit permission |
| **Super Admin** | Global access across all customer, seller, and admin domains, audit logs, indexing controls | `1=1` (unrestricted retrieval with audit-trail preservation) | Unauthenticated execution |

### Module Rules:
1. **Module Self-Containment**: `src/modules/ai/` manages role routing, authorization, and chat synthesis. `src/modules/rag/` manages data ingestion and synchronization.
2. **Pluggable Architecture**: Adding future modules (e.g. `src/modules/analytics/`) requires only creating the module folder and registering its router in `src/app.ts`.
3. **No Cross-Module Coupling**: Modules interact only through clean public services and contracts.
4. **Natural User Responses**: AI shopping recommendations must remain conversational, natural, and helpful (never robotic "I do not know" when relevant products exist).
