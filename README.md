# document-ai-assistant

Dieser Proof of Concept (PoC) erprobt, wie ein lokaler KI-Assistent Fragen zu
eigenen Dokumenten beantworten kann. Das Node.js-Programm liest Textdateien aus
`documents/` ein und nimmt Fragen über das Terminal entgegen. Es vergleicht die
Frage semantisch mit den Dokumentabschnitten und nutzt die ähnlichsten
Abschnitte als Kontext für die Antwort.

## Starten

Vorausgesetzt sind Node.js und ein lokal laufender Ollama-Server auf Port 11434.
Lade die beiden Modelle und lege mindestens eine UTF-8-Textdatei (`.txt`) im
Ordner `documents/` ab. Starte dann den Assistenten im Projektordner.

```sh
ollama pull embeddinggemma
ollama pull qwen3:4b
node ask.mjs
```

Gib deine Frage im Terminal ein. Mit `exit` beendest du das Programm.

## Suche und Cache

Beim Start zerlegt der Assistent die Dokumente in Abschnitte. `embeddinggemma`
erzeugt Embeddings für die Abschnitte und für jede Frage. Die Suche wählt anhand
der Kosinusähnlichkeit bis zu drei Abschnitte aus. `qwen3:4b` erhält diese
Abschnitte zusammen mit der Frage und soll auf Deutsch mit Dateinamen als
Quellenangaben antworten.

Der Assistent speichert Abschnittstexte und Embeddings in
`.cache/document-index.json`. Bei folgenden Starts verwendet er den Index
erneut, solange Abschnitte, Embedding-Modell und Cache-Version übereinstimmen.
Bei Änderungen baut er den Index neu auf. Git ignoriert `documents/` und
`.cache/`.

## PDF-Experiment

Die Frage-Antwort-Funktion lädt derzeit `.txt`-Dateien. Das separate Skript
`test-pdf.mjs` erprobt die Textextraktion aus PDFs mit `pdf-parse`. Für einen
Probelauf lege eine PDF mit Textschicht als `documents/schulungsplanung.pdf`
ab und führe `npm ci` und anschließend `node test-pdf.mjs` aus.
