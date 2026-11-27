export interface EcomProductRow {
  id: string;
  name: string;
  slug?: string;
  description?: string;
  status?: string;
  specifications?: Record<string, any> | null;
  updatedAt: Date | string;
  createdAt?: Date | string;
  category_name?: string | null;
  brand_name?: string | null;
  min_price?: number | string | null;
}

// Format an e-commerce product into rich, conversational semantic text for RAG
export function buildProductSemanticText(product: EcomProductRow): string {
  const lines: string[] = [];

  lines.push(`Product: ${product.name}`);
  if (product.brand_name) lines.push(`Brand: ${product.brand_name}`);
  if (product.category_name) lines.push(`Category: ${product.category_name}`);
  if (product.min_price && Number(product.min_price) > 0) {
    lines.push(`Price: ₹${Number(product.min_price).toLocaleString('en-IN')}`);
  }

  if (product.description) {
    lines.push(`\nDescription:\n${product.description.trim()}`);
  }

  if (product.specifications && typeof product.specifications === 'object') {
    lines.push('\nSpecifications:');
    for (const [section, details] of Object.entries(product.specifications)) {
      if (details && typeof details === 'object') {
        const subSpecs = Object.entries(details)
          .map(([k, v]) => `${k}: ${v}`)
          .join(', ');
        lines.push(`- ${section}: ${subSpecs}`);
      } else if (details) {
        lines.push(`- ${section}: ${details}`);
      }
    }
  }

  return lines.join('\n');
}
