export type UserRole = 'customer' | 'seller' | 'admin' | 'superadmin';

export interface ChatRequestDto {
  query: string;
  top_k?: number;
  role?: UserRole;
  userId?: string;
  sellerId?: string;
  permissions?: string[];
}

export interface RetrievedSourceDto {
  id: number | string;
  content: string;
  score: number;
  metadata: Record<string, unknown>;
}

export interface ChatResponseDto {
  answer: string;
  role: UserRole;
  sources: RetrievedSourceDto[];
  timestamp: string;
}

export interface SecurityContext {
  userId?: string;
  sellerId?: string;
  role: UserRole;
  permissions: string[];
  requestId?: string;
}
