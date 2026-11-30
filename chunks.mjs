export function createChunks(
  documents,
  { maxChars = 800, overlapChars = 120 } = {},
) {
  if (!Number.isInteger(maxChars) || maxChars <= 0) {
    throw new Error('maxChars muss eine positive ganze Zahl sein.');
  }

  if (
    !Number.isInteger(overlapChars) ||
    overlapChars < 0 ||
    overlapChars >= maxChars
  ) {
    throw new Error(
      'overlapChars muss mindestens 0 und kleiner als maxChars sein.',
    );
  }

  const chunks = [];

  for (const document of documents) {
    const normalizedText = document.text.replace(/\r\n?/g, '\n');

    const paragraphs = normalizedText
      .split(/\n[ \t]*\n+/)
      .map((paragraph) => paragraph.trim())
      .filter((paragraph) => paragraph.length > 0);

    let chunkNumber = 1;

    for (const paragraph of paragraphs) {
      let start = 0;

      while (start < paragraph.length) {
        const end = Math.min(start + maxChars, paragraph.length);
        const text = paragraph.slice(start, end).trim();

        if (text) {
          chunks.push({
            id: `${document.name}#${chunkNumber}`,
            source: document.name,
            text,
          });

          chunkNumber++;
        }

        // Der Absatz ist vollständig verarbeitet.
        if (end === paragraph.length) {
          break;
        }

        // Ein Stück zurückgehen, damit sich die Chunks überlappen.
        start = end - overlapChars;
      }
    }
  }

  return chunks;
}
