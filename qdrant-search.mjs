import { createHash } from 'node:crypto';
import { embeddingModel, embedTexts } from './embeddings.mjs';
import { ensureCollection, requestQdrant } from './qdrant.mjs';

const batchSize = 64;
const collectionPrefix = `document_ai_${encodeURIComponent(embeddingModel)}`;
const aliasName = `${collectionPrefix}_active`;

/**
 * Erstellt die Embeddings und veröffentlicht den Index erst nach dem letzten Stapel.
 */
export async function reloadQdrantIndex(chunks) {
  if (chunks.length === 0) {
    throw new Error('Die Dokumente enthalten keine indexierbaren Abschnitte.');
  }

  const vectors = await embedTexts(chunks.map((chunk) => chunk.text));
  const index = chunks.map((chunk, position) => ({
    ...chunk,
    embedding: vectors[position],
  }));

  const dimension = vectors[0].length;
  const collectionName = `${collectionPrefix}_${dimension}_${hashIndex(index)}`;
  const collection = `/collections/${collectionName}`;
  await ensureCollection(collection, dimension);

  for (let offset = 0; offset < index.length; offset += batchSize) {
    const points = index.slice(offset, offset + batchSize).map(toQdrantPoint);

    // Qdrant bestätigt jeden Stapel erst, wenn die Punkte geschrieben sind.
    const result = await requestQdrant(`${collection}/points?wait=true`, 'PUT', { points });
    console.log('Qdrant-Ergebnis für geschriebenen Stapel', result);
  }

  // Qdrant führt beide Alias-Aktionen atomar aus. Bis dahin bleibt der bisherige Index aktiv.
  await requestQdrant('/collections/aliases', 'POST', {
    actions: [
      { delete_alias: { alias_name: aliasName } },
      { create_alias: { alias_name: aliasName, collection_name: collectionName } },
    ],
  });
}

export async function ensureActiveQdrantIndex() {
  const { aliases } = await requestQdrant('/aliases');
  if (!aliases.some((alias) => alias.alias_name === aliasName)) {
    throw new Error('Kein aktiver Qdrant-Index vorhanden. Starte zuerst node ask.mjs --reload.');
  }
}

export async function searchQdrant(question, limit = 3) {
  const [query] = await embedTexts([question]);
  const { points } = await requestQdrant(
    `/collections/${aliasName}/points/query`,
    'POST',
    {
      query,
      limit,
      with_payload: ['id', 'source', 'text'],
    },
  );

  return points.map(({ payload, score }) => ({ ...payload, score }));
}

function hashIndex(index) {
  // Identische Abschnittsinhalte und Vektoren ergeben dieselbe Collection.
  const hash = createHash('sha256');
  for (const chunk of index) {
    hash.update(JSON.stringify(chunk));
  }
  return hash.digest('hex');
}

function toQdrantPoint(chunk) {
  // Innerhalb der Collection genügt die Abschnitts-ID für eine stabile Punkt-ID.
  const hex = createHash('sha256').update(chunk.id).digest('hex');
  const id = [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20, 32),
  ].join('-');

  return {
    id,
    vector: chunk.embedding,
    payload: {
      id: chunk.id,
      source: chunk.source,
      text: chunk.text,
    },
  };
}
