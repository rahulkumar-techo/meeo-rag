import { FastifyRequest } from 'fastify';
import { SecurityContext, UserRole } from '../dto/chat-request.dto.js';

// Extract caller identity and role from gateway headers or request body
export function extractSecurityContext(
  request: FastifyRequest,
  bodyRole?: UserRole
): SecurityContext {
  const headers = request.headers;

  // Read role from header or request body (default to customer for least privilege)
  const headerRole = (headers['x-user-role'] as string)?.toLowerCase();
  const rawRole = (bodyRole || headerRole || 'customer') as string;

  let role: UserRole = 'customer';
  if (rawRole === 'superadmin' || rawRole === 'super_admin') {
    role = 'superadmin';
  } else if (rawRole === 'admin') {
    role = 'admin';
  } else if (rawRole === 'seller') {
    role = 'seller';
  }

  // Parse permissions list from comma-separated header
  const permissionsHeader = headers['x-permissions'] as string;
  const permissions = permissionsHeader
    ? permissionsHeader.split(',').map((p) => p.trim())
    : [];

  return {
    userId: (headers['x-user-id'] as string) || undefined,
    sellerId: (headers['x-seller-id'] as string) || undefined,
    role,
    permissions,
    requestId: (headers['x-request-id'] as string) || request.id,
  };
}

// Verify if admin has a required permission
export function hasPermission(context: SecurityContext, permission: string): boolean {
  if (context.role === 'superadmin') return true;
  if (context.role !== 'admin') return false;
  return context.permissions.includes('*') || context.permissions.includes(permission);
}
