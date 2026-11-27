import { RetrievedSourceDto, SecurityContext } from '../dto/chat-request.dto.js';

// Format retrieved documents into prompt context with role-appropriate sanitization
export function buildRagContext(
  sources: RetrievedSourceDto[],
  context: SecurityContext
): string {
  if (!sources || sources.length === 0) {
    return 'No relevant internal catalog or knowledge documents found.';
  }

  const sections = sources.map((source, index) => {
    const meta = source.metadata || {};

    // Sanitize non-public metadata for customer role
    const headerParts: string[] = [`[Source #${index + 1}]`];
    if (meta.name) headerParts.push(`Product: ${meta.name}`);
    if (meta.category) headerParts.push(`Category: ${meta.category}`);
    if (meta.brand) headerParts.push(`Brand: ${meta.brand}`);
    if (meta.min_price || meta.price) {
      headerParts.push(`Price: ₹${meta.min_price || meta.price}`);
    }
    if (meta.product_url) {
      headerParts.push(`Link: ${meta.product_url}`);
    }

    // Sellers and Admins can see SKU and order/inventory references
    if (context.role !== 'customer') {
      if (meta.sku) headerParts.push(`SKU: ${meta.sku}`);
      if (meta.seller_id) headerParts.push(`SellerId: ${meta.seller_id}`);
    }

    return `${headerParts.join(' | ')}\n${source.content.trim()}`;
  });

  return sections.join('\n\n---\n\n');
}
