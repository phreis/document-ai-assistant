import { readFile, readdir } from 'node:fs/promises';
import { extname } from 'node:path';
import { readPdfText } from './pdf-reader.mjs';

export async function loadDocuments(directoryUrl) {
  const entries = await readdir(directoryUrl, {
    withFileTypes: true,
  });

  const supportedExtensions = new Set(['.txt', '.pdf']);

  const fileNames = entries
    .filter(
      (entry) =>
        entry.isFile() &&
        supportedExtensions.has(extname(entry.name).toLowerCase()),
    )
    .map((entry) => entry.name)
    .sort();

  if (fileNames.length === 0) {
    throw new Error(
      'Im Dokumentordner wurden keine TXT- oder PDF-Dateien gefunden.',
    );
  }

  const documents = [];

  for (const fileName of fileNames) {
    const fileUrl = new URL(encodeURIComponent(fileName), directoryUrl);
    const extension = extname(fileName).toLowerCase();

    console.log(`Lese Dokument: ${fileName}`);

    let text;

    if (extension === '.pdf') {
      text = await readPdfText(fileUrl);
    } else {
      text = await readFile(fileUrl, 'utf8');
    }

    documents.push({
      name: fileName,
      text,
    });
  }

  return documents;
}
export function formatDocuments(documents) {
  return documents
    .map(
      (document) => `DATEI: ${document.name}\n${document.text}\nENDE DER DATEI`,
    )
    .join('\n\n');
}
