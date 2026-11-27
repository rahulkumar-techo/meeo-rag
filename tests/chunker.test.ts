import assert from 'node:assert';
import test from 'node:test';
import { chunkText } from '../src/modules/rag/index.js';

test('Chunker Unit Tests', async (t) => {
  await t.test('returns single chunk when text is shorter than chunkSize', () => {
    const text = 'This is a short text.';
    const chunks = chunkText(text, 100, 20);
    assert.strictEqual(chunks.length, 1);
    assert.strictEqual(chunks[0], text);
  });

  await t.test('splits text into multiple overlapping chunks', () => {
    const longText = 'Sentence one. Sentence two. Sentence three. Sentence four. Sentence five. Sentence six. Sentence seven.';
    const chunks = chunkText(longText, 40, 10);
    assert.ok(chunks.length > 1);
    for (const chunk of chunks) {
      assert.ok(chunk.length > 0);
    }
  });

  await t.test('returns empty array for empty string', () => {
    const chunks = chunkText('');
    assert.strictEqual(chunks.length, 0);
  });
});
