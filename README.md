# document-ai-assistant

Dieser Proof of Concept (PoC) erprobt, wie ein lokaler KI-Assistent Fragen zu
eigenen Dokumenten beantworten kann. Das Node.js-Programm liest Textdateien und
PDFs aus `documents/` ein und nimmt Fragen über das Terminal entgegen. Es vergleicht die
Frage semantisch mit den Dokumentabschnitten und nutzt die ähnlichsten
Abschnitte als Kontext für die Antwort.

## Starten

Vorausgesetzt sind Node.js (20.16 bis unter 21 oder ab 22.3) und ein lokal
laufender Ollama-Server auf Port 11434. Lege mindestens eine UTF-8-Textdatei
(`.txt`) oder eine PDF mit Textschicht (`.pdf`) im Ordner `documents/` ab.
Für gescannte PDFs ohne Textschicht ist vorher eine Texterkennung (OCR) nötig.
Führe im Projektordner folgende Befehle aus.

```sh
npm ci
ollama pull embeddinggemma
ollama pull qwen3:4b
node ask.mjs
```

Gib deine Frage im Terminal ein. Mit `exit` beendest du das Programm.

## Suche und Cache

Beim Start trennt der Assistent den Dokumenttext an Leerzeilen. Lange Absätze
teilt er in Abschnitte von höchstens 800 Zeichen mit einer vorgesehenen
Überlappung von 120 Zeichen. Das Terminal zeigt für jeden Abschnitt die ID,
die Länge und den Text an. `embeddinggemma`
erzeugt Embeddings für die Abschnitte und für jede Frage. Die Suche wählt anhand
der Kosinusähnlichkeit bis zu drei Abschnitte aus. `qwen3:4b` erhält diese
Abschnitte zusammen mit der Frage und soll auf Deutsch mit Dateinamen als
Quellenangaben antworten.

Der Assistent speichert Abschnittstexte und Embeddings in
`.cache/document-index.json`. Bei folgenden Starts verwendet er den Index
erneut, solange Abschnitte, Embedding-Modell und Cache-Version übereinstimmen.
Bei Änderungen baut er den Index neu auf. Git ignoriert `documents/` und
`.cache/`.

## Tests

`node test-chunks.mjs` prüft Abschnittslänge, Überlappung und ungültige
Parameter. Für einen separaten Test der PDF-Textextraktion mit `pdf-parse`
lege eine PDF mit Textschicht als `documents/schulungsplanung.pdf` ab und
führe nach `npm ci` den Befehl `node test-pdf.mjs` aus.
