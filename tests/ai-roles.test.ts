import assert from 'node:assert';
import test, { describe } from 'node:test';
import { buildApp } from '../src/app.js';
import { extractSecurityContext, hasPermission } from '../src/modules/ai/authorization/permission.service.js';
import { buildRetrievalPolicyFilter } from '../src/modules/ai/authorization/retrieval-policy.service.js';

describe('Role-Based Access Control and Retrieval Policy Tests', () => {
  test('extractSecurityContext defaults to customer when no role is given', () => {
    const mockReq = { headers: {} } as any;
    const ctx = extractSecurityContext(mockReq);
    assert.strictEqual(ctx.role, 'customer');
    assert.strictEqual(ctx.userId, undefined);
  });

  test('extractSecurityContext parses seller and admin headers correctly', () => {
    const mockReq = {
      headers: {
        'x-user-role': 'seller',
        'x-user-id': 'usr-123',
        'x-seller-id': 'sel-456',
      },
    } as any;
    const ctx = extractSecurityContext(mockReq);
    assert.strictEqual(ctx.role, 'seller');
    assert.strictEqual(ctx.sellerId, 'sel-456');
    assert.strictEqual(ctx.userId, 'usr-123');
  });

  test('hasPermission checks admin permissions accurately', () => {
    const adminCtx = {
      role: 'admin' as const,
      permissions: ['analytics:read', 'orders:read'],
    };
    assert.strictEqual(hasPermission(adminCtx, 'analytics:read'), true);
    assert.strictEqual(hasPermission(adminCtx, 'users:delete'), false);

    const superAdminCtx = {
      role: 'superadmin' as const,
      permissions: [],
    };
    assert.strictEqual(hasPermission(superAdminCtx, 'anything'), true);
  });

  test('buildRetrievalPolicyFilter restricts customer to public catalog & own orders', () => {
    const customerFilter = buildRetrievalPolicyFilter({
      role: 'customer',
      userId: 'user-789',
      permissions: [],
    });
    assert.ok(customerFilter.sqlFilter.includes('public_catalog'));
    assert.ok(customerFilter.sqlFilter.includes('metadata->>\'user_id\''));
    assert.deepStrictEqual(customerFilter.params, ['user-789']);
  });

  test('buildRetrievalPolicyFilter restricts seller to own business data', () => {
    const sellerFilter = buildRetrievalPolicyFilter({
      role: 'seller',
      sellerId: 'seller-999',
      permissions: [],
    });
    assert.ok(sellerFilter.sqlFilter.includes('seller_guidelines'));
    assert.ok(customerFilterIncludesSeller(sellerFilter.sqlFilter));
    assert.deepStrictEqual(sellerFilter.params, ['seller-999']);
  });

  test('buildRetrievalPolicyFilter grants Super Admin global access (1=1)', () => {
    const superAdminFilter = buildRetrievalPolicyFilter({
      role: 'superadmin',
      permissions: [],
    });
    assert.strictEqual(superAdminFilter.sqlFilter, '1=1');
    assert.deepStrictEqual(superAdminFilter.params, []);
  });
});

function customerFilterIncludesSeller(filter: string): boolean {
  return filter.includes("metadata->>'seller_id'");
}

describe('AI Role-Based Endpoints HTTP Tests', () => {
  const app = buildApp();

  test('POST /chat/customer returns 400 when query is missing', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/chat/customer',
      payload: {},
    });
    assert.strictEqual(response.statusCode, 400);
    const body = JSON.parse(response.body);
    assert.strictEqual(body.error, 'Field "query" is required');
  });

  test('POST /chat/seller returns 400 when query is missing', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/chat/seller',
      payload: { query: '   ' },
    });
    assert.strictEqual(response.statusCode, 400);
  });

  test('POST /chat/admin returns 400 when query is missing', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/chat/admin',
      payload: {},
    });
    assert.strictEqual(response.statusCode, 400);
  });
});
