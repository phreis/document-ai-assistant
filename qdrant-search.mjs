import { createHash } from 'node:crypto';
import { embeddingModel, embedTexts } from './embeddings.mjs';
import { ensureCollection, requestQdrant } from './qdrant.mjs';

const batchSize = 64;

export async function prepareQdrantSearch(index) {
  if (index.length === 0) {
    return async () => [];
  }

  const dimension = index[0].embedding.length;
  const collection = `/collections/document_ai_${encodeURIComponent(embeddingModel)}_${dimension}`;
  await ensureCollection(collection, dimension);

  // Jede Suche wird auf genau den Dokumentstand dieses Starts begrenzt.
  const hash = createHash('sha256');
  for (const chunk of index) {
    hash.update(JSON.stringify(chunk));
  }
  const snapshot = hash.digest('hex');

  for (let offset = 0; offset < index.length; offset += batchSize) {
    const points = index.slice(offset, offset + batchSize).map((chunk) => {
      const hex = createHash('sha256')
        .update(JSON.stringify([snapshot, chunk.id]))
        .digest('hex');
      const id = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;

      return {
        id,
        vector: chunk.embedding,
        payload: { id: chunk.id, source: chunk.source, text: chunk.text, snapshot },
      };
    });

    await requestQdrant(`${collection}/points?wait=true`, 'PUT', { points });
  }

  return async (question, limit = 3) => {
    const [query] = await embedTexts([question]);
    const { points } = await requestQdrant(`${collection}/points/query`, 'POST', {
      query,
      limit,
      with_payload: ['id', 'source', 'text'],
      filter: { must: [{ key: 'snapshot', match: { value: snapshot } }] },
    });

    return points.map(({ payload, score }) => ({ ...payload, score }));
  };
}
