import { config } from '../../../config/env.js';

// Splits large text into smaller overlapping chunks for vector embedding
export function chunkText(
  text: string,
  chunkSize = config.chunkSize,
  overlap = config.chunkOverlap
): string[] {
  const cleaned = text.trim();
  if (cleaned.length <= chunkSize) {
    return cleaned.length > 0 ? [cleaned] : [];
  }

  const chunks: string[] = [];
  let startIndex = 0;

  while (startIndex < cleaned.length) {
    let endIndex = startIndex + chunkSize;

    // Try not to cut words in half if within bounds
    if (endIndex < cleaned.length) {
      const lastSpace = cleaned.lastIndexOf(' ', endIndex);
      if (lastSpace > startIndex + (chunkSize / 2)) {
        endIndex = lastSpace;
      }
    }

    const chunk = cleaned.slice(startIndex, endIndex).trim();
    if (chunk.length > 0) {
      chunks.push(chunk);
    }

    // Advance window with overlap
    startIndex += chunkSize - overlap;
  }

  return chunks;
}
