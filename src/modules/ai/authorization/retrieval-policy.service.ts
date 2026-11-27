import { SecurityContext } from '../dto/chat-request.dto.js';

export interface RetrievalScopeFilter {
  sqlFilter: string;
  params: unknown[];
}

// Build strict SQL filter clause based on user role to guarantee data isolation
export function buildRetrievalPolicyFilter(
  context: SecurityContext,
  paramStartIndex = 2
): RetrievalScopeFilter {
  let paramIdx = paramStartIndex;
  const params: unknown[] = [];

  switch (context.role) {
    case 'customer': {
      // Customer: public catalog + policies + FAQs + own orders/profile only
      if (context.userId) {
        params.push(context.userId);
        const userParam = `$${paramIdx++}`;
        return {
          sqlFilter: `(
            metadata->>'scope' IS NULL 
            OR metadata->>'scope' IN ('public_catalog', 'policies', 'faqs')
            OR (metadata->>'scope' IN ('profile', 'orders') AND metadata->>'user_id' = ${userParam})
          )`,
          params,
        };
      }

      // Anonymous / public visitor: public catalog and platform policies only
      return {
        sqlFilter: `(metadata->>'scope' IS NULL OR metadata->>'scope' IN ('public_catalog', 'policies', 'faqs'))`,
        params,
      };
    }

    case 'seller': {
      // Seller: public catalog + seller guidelines + own products/orders/analytics
      if (context.sellerId) {
        params.push(context.sellerId);
        const sellerParam = `$${paramIdx++}`;
        return {
          sqlFilter: `(
            metadata->>'scope' IN ('public_catalog', 'seller_guidelines', 'platform_policies')
            OR (metadata->>'seller_id' = ${sellerParam})
          )`,
          params,
        };
      }

      // Seller without sellerId: restricted to public catalog and seller guidelines
      return {
        sqlFilter: `(metadata->>'scope' IN ('public_catalog', 'seller_guidelines', 'platform_policies'))`,
        params,
      };
    }

    case 'admin': {
      // Admin: access domains according to assigned permissions
      const allowedScopes: string[] = ['public_catalog', 'platform_policies', 'seller_guidelines'];
      if (context.permissions.includes('*') || context.permissions.includes('analytics:read')) {
        allowedScopes.push('platform_analytics');
      }
      if (context.permissions.includes('*') || context.permissions.includes('orders:read')) {
        allowedScopes.push('orders');
      }
      if (context.permissions.includes('*') || context.permissions.includes('support:read')) {
        allowedScopes.push('support_records');
      }
      if (context.permissions.includes('*') || context.permissions.includes('sellers:read')) {
        allowedScopes.push('seller_analytics');
      }

      params.push(allowedScopes);
      const scopesParam = `$${paramIdx++}`;
      return {
        sqlFilter: `(metadata->>'scope' IS NULL OR metadata->>'scope' = ANY(${scopesParam}))`,
        params,
      };
    }

    case 'superadmin': {
      // Super Admin: global access to all approved domains
      return {
        sqlFilter: `1=1`,
        params,
      };
    }
  }
}
