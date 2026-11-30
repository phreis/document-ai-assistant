import assert from 'node:assert/strict';
import { createChunks } from './chunks.mjs';

const documents = [
  {
    name: 'test.txt',
    text: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  },
];

const chunks = createChunks(documents, {
  maxChars: 10,
  overlapChars: 3,
});

assert.deepEqual(
  chunks.map((chunk) => chunk.text),
  ['ABCDEFGHIJ', 'HIJKLMNOPQ', 'OPQRSTUVWX', 'VWXYZ'],
);

assert.ok(chunks.every((chunk) => chunk.text.length <= 10));

assert.equal(chunks[0].text.slice(-3), chunks[1].text.slice(0, 3));

assert.throws(() =>
  createChunks(documents, {
    maxChars: 10,
    overlapChars: 10,
  }),
);

console.log('Chunk-Länge, Überlappung und Parameterprüfung funktionieren.');
