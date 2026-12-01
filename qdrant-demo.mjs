import { ensureCollection, requestQdrant } from './qdrant.mjs';

const collection = '/collections/document_ai_lernbeispiel';

try {
  await ensureCollection(collection, 2);

  await requestQdrant(`${collection}/points?wait=true`, 'PUT', {
    points: [
      { id: 1, vector: [1, 0], payload: { text: 'Erster Abschnitt' } },
      { id: 2, vector: [1, 1], payload: { text: 'Zweiter Abschnitt' } },
      { id: 3, vector: [0, 1], payload: { text: 'Dritter Abschnitt' } },
    ],
  });

  const { points } = await requestQdrant(`${collection}/points/query`, 'POST', {
    query: [1, 0],
    limit: 3,
    with_payload: true,
  });

  for (const { id, score, payload } of points) {
    console.log(`${id}. ${payload.text} (Score: ${score.toFixed(3)})`);
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
