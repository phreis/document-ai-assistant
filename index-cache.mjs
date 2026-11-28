import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { embeddingModel } from './embeddings.mjs';
import { createIndex } from './semantic-search.mjs';

const cacheDirectory = new URL('./.cache/', import.meta.url);
const cacheFile = new URL('document-index.json', cacheDirectory);

// Bei späteren Änderungen an der Embedding-Aufbereitung erhöhen.
const cacheVersion = 1;

function createFingerprint(chunks) {
  const input = JSON.stringify({
    version: cacheVersion,
    model: embeddingModel,
    chunks,
  });

  return createHash('sha256').update(input).digest('hex');
}

export async function loadOrCreateIndex(chunks) {
  const fingerprint = createFingerprint(chunks);

  let cached = null;

  try {
    const content = await readFile(cacheFile, 'utf8');
    cached = JSON.parse(content);
  } catch (error) {
    if (error.code === 'ENOENT') {
      console.log('Noch kein gespeicherter Index vorhanden.');
    } else if (error instanceof SyntaxError) {
      console.log('Die Indexdatei enthält ungültiges JSON.');
    } else {
      throw error;
    }
  }

  if (
    cached?.fingerprint === fingerprint &&
    Array.isArray(cached.index) &&
    cached.index.length === chunks.length
  ) {
    console.log('Gespeicherten Embedding-Index geladen.');
    return cached.index;
  }

  console.log('Embedding-Index neu erstellen …');
  const index = await createIndex(chunks);

  const cacheData = {
    version: cacheVersion,
    model: embeddingModel,
    fingerprint,
    createdAt: new Date().toISOString(),
    index,
  };

  await mkdir(cacheDirectory, { recursive: true });
  await writeFile(cacheFile, JSON.stringify(cacheData, null, 2), 'utf8');

  console.log('Embedding-Index erstellt und gespeichert.');

  return index;
}
