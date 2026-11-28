import { readPdfText } from './pdf-reader.mjs';

const fileUrl = new URL('./documents/schulungsplanung.pdf', import.meta.url);

try {
  const text = await readPdfText(fileUrl);

  console.log('Extrahierter PDF-Text:\n');
  console.log(text);
  console.log(`\nZeichenanzahl: ${text.length}`);
} catch (error) {
  console.error('PDF konnte nicht gelesen werden:', error.message);
  process.exitCode = 1;
}
