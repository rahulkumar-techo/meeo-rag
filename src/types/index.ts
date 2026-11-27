export interface IngestDocumentInput {
  content: string;
  metadata?: Record<string, unknown>;
}

export interface IngestRequest {
  documents?: IngestDocumentInput[];
  content?: string;
  metadata?: Record<string, unknown>;
}

export interface DocumentChunk {
  content: string;
  metadata: Record<string, unknown>;
  vector: number[];
}

export interface RetrievedDocument {
  id: number;
  content: string;
  metadata: Record<string, unknown>;
  score: number;
}

export interface ChatRequest {
  query: string;
  top_k?: number;
}

export interface ChatResponse {
  query: string;
  answer: string;
  sources: RetrievedDocument[];
}

export interface HealthResponse {
  status: string;
  timestamp: string;
}
