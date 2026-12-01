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

## Qdrant Lernschritt 1

Starte Qdrant in einem eigenen Terminal mit laufendem Docker:

```sh
docker run --rm --name document-ai-qdrant -p 127.0.0.1:6333:6333 qdrant/qdrant
```

Führe dann im Projektordner `node qdrant-demo.mjs` aus. Das Skript legt eine
Collection für zweidimensionale Vektoren an. Jeder gespeicherte Punkt hat eine
ID, einen Vektor und einen Text im Payload. Beim erneuten Start ersetzt der
Upsert die Punkte mit denselben IDs. Der Demo-Container speichert die
Collection für die Dauer seiner Laufzeit.

Für den Suchvektor `[1, 0]` erwarten wir die Scores `1.000`, `0.707` und
`0.000`. Die Kosinusähnlichkeit bewertet den Winkel zwischen den Vektoren.
Experimentiere mit `query: [0, 1]` und überlege vor dem Ausführen, welcher
Abschnitt jetzt oben stehen sollte.

## Qdrant Lernschritt 2

Starte den Assistenten mit laufendem Qdrant und Ollama so:

```sh
node ask.mjs --qdrant --show-context
```

Der Assistent lädt die Dokument-Embeddings aus dem JSON-Cache oder erzeugt sie
mit Ollama. In Qdrant speichert er pro Abschnitt den Vektor und als Payload
die Abschnitts-ID, den Dateinamen und den Text. Die Collection verwendet die
Vektordimension des Embedding-Modells und Kosinusähnlichkeit.

Für jede Frage erzeugt Ollama einen Vektor mit demselben Modell. Qdrant liefert
bis zu drei ähnliche Abschnitte samt Score und Payload. Mit `--show-context`
siehst du den Text, den der Assistent anschließend an das Chatmodell übergibt.
Für einen Vergleich kannst du dieselbe Frage ohne `--qdrant` stellen. Dann
berechnet Node.js die Ähnlichkeit aus den gecachten Vektoren.

Beim Start mit `--qdrant` schreibt der Assistent die Punkte per Upsert. Die IDs
bleiben für denselben Dokumentstand gleich. Bei Änderungen bleiben ältere
Punkte gespeichert. Ein Filter schließt sie aus der aktuellen Suche aus.

## Tests

`node test-chunks.mjs` prüft Abschnittslänge, Überlappung und ungültige
Parameter. Für einen separaten Test der PDF-Textextraktion mit `pdf-parse`
lege eine PDF mit Textschicht als `documents/schulungsplanung.pdf` ab und
führe nach `npm ci` den Befehl `node test-pdf.mjs` aus.
