const qdrantUrl = 'http://127.0.0.1:6333';

export async function requestQdrant(path, method = 'GET', body) {
  let response;
  try {
    response = await fetch(qdrantUrl + path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
    });
  } catch (error) {
    throw new Error(`Qdrant-Anfrage an ${qdrantUrl} fehlgeschlagen: ${error.cause?.code ?? error.message}`, {
      cause: error,
    });
  }

  if (!response.ok) {
    throw new Error(`${method} ${path} (${response.status}): ${await response.text()}`);
  }

  const { result } = await response.json();
  return result;
}

export async function ensureCollection(path, size) {
  const collectionExists = async () => (await requestQdrant(`${path}/exists`)).exists;
  if (await collectionExists()) {
    return;
  }

  try {
    await requestQdrant(path, 'PUT', {
      vectors: { size, distance: 'Cosine' },
    });
  } catch (error) {
    // Ein paralleler Start kann die Collection inzwischen angelegt haben.
    if (!(await collectionExists())) {
      throw error;
    }
  }
}
