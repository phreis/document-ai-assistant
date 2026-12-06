import { createHash } from 'node:crypto';
import { embeddingModel, embedTexts } from './embeddings.mjs';
import { ensureCollection, requestQdrant } from './qdrant.mjs';

const batchSize = 64;

/**
 * Speichert die Dokumentabschnitte samt Embeddings in Qdrant und gibt eine
 * Suchfunktion für diesen Indexstand zurück. Bei leerem Index liefert sie
 * ohne Anfragen an Qdrant oder Ollama eine leere Trefferliste.
 */
export async function prepareQdrantSearch(index) {
  if (index.length === 0) {
    return async () => [];
  }

  // Modell und Vektordimension bestimmen, welche Collection verwendet wird.
  const dimension = index[0].embedding.length;
  const collection = `/collections/document_ai_${encodeURIComponent(embeddingModel)}_${dimension}`;
  await ensureCollection(collection, dimension);

  const snapshot = hashIndex(index);

  for (let offset = 0; offset < index.length; offset += batchSize) {
    const points = index
      .slice(offset, offset + batchSize)
      .map((chunk) => toQdrantPoint(chunk, snapshot));

    // Qdrant bestätigt jeden Stapel erst, wenn die Punkte geschrieben sind.
    const result = await requestQdrant(`${collection}/points?wait=true`, 'PUT', { points });
    console.log('Qdrant-Ergebnis für geschriebenen Stapel', result);
  }

  return async (question, limit = 3) => {
    const [query] = await embedTexts([question]);
    const { points } = await requestQdrant(
      `${collection}/points/query`,
      'POST',
      {
        query,
        limit,
        with_payload: ['id', 'source', 'text'],
        // Die gemeinsam genutzte Collection kann mehrere Indexstände enthalten.
        filter: { must: [{ key: 'snapshot', match: { value: snapshot } }] },
      },
    );

    return points.map(({ payload, score }) => ({ ...payload, score }));
  };
}

function hashIndex(index) {
  // Der Hash berücksichtigt den vollständigen Inhalt und die Reihenfolge der Abschnitte.
  const hash = createHash('sha256');
  for (const chunk of index) {
    hash.update(JSON.stringify(chunk));
  }
  return hash.digest('hex');
}

function toQdrantPoint(chunk, snapshot) {
  // Derselbe Abschnitt erhält im selben Indexstand dieselbe Punkt-ID.
  // Die ersten 32 Hex-Zeichen des Hashes werden im UUID-Format gruppiert.
  const hex = createHash('sha256')
    .update(JSON.stringify([snapshot, chunk.id]))
    .digest('hex');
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
      snapshot,
    },
  };
}
