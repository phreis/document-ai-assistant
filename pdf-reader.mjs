import { readFile } from 'node:fs/promises';
import { PDFParse } from 'pdf-parse';

export async function readPdfText(fileUrl) {
  // PDF als Binärdaten einlesen, nicht als UTF-8-Text.
  const buffer = await readFile(fileUrl);

  const parser = new PDFParse({
    data: new Uint8Array(buffer),
  });

  try {
    const result = await parser.getText();
    const text = result.text.trim();

    if (!text) {
      throw new Error(
        'Kein Text aus der PDF extrahiert. Eventuell ist Texterkennung (OCR) nötig.',
      );
    }

    return text;
  } finally {
    await parser.destroy();
  }
}
