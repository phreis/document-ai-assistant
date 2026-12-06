# document-ai-assistant

Dieser Proof of Concept (PoC) erprobt, wie ein lokaler KI-Assistent Fragen zu
eigenen Dokumenten beantworten kann. Das Node.js-Programm liest Textdateien und
PDFs aus `documents/` ein und nimmt Fragen über das Terminal entgegen. Es vergleicht die
Frage semantisch mit den Dokumentabschnitten und nutzt die ähnlichsten
Abschnitte als Kontext für die Antwort.

## Starten

Vorausgesetzt sind Node.js (20.16 bis unter 21 oder ab 22.3), Docker mit
Compose und ein lokal laufender Ollama-Server auf Port 11434. Docker Compose
stellt Qdrant auf `127.0.0.1:6333` bereit. Lege mindestens eine UTF-8-Textdatei
(`.txt`) oder eine PDF mit Textschicht (`.pdf`) im Ordner `documents/` ab.
Für gescannte PDFs ohne Textschicht ist vorher eine Texterkennung (OCR) nötig.
Führe im Projektordner folgende Befehle aus.

```sh
npm ci
ollama pull embeddinggemma
ollama pull qwen3:4b
docker compose up -d
node ask.mjs --reload
```

Gib deine Frage im Terminal ein. Mit `exit` beendest du das Programm.

## Dokumente aktualisieren

Mit `node ask.mjs --reload` liest der Assistent die TXT- und PDF-Dateien aus
`documents/` ein. Er unterteilt den Text in Abschnitte von höchstens 800
Zeichen mit einer vorgesehenen Überlappung von 120 Zeichen. Ollama erzeugt
mit `embeddinggemma` die Embeddings. Qdrant speichert pro Abschnitt den
Vektor, die Abschnitts-ID, den Dateinamen und den Text.

Sobald alle Abschnitte geschrieben sind, aktiviert Qdrant den neuen Index
über einen Collection-Alias. Frühere Collections bleiben gespeichert. Das
Docker-Volume bewahrt die Qdrant-Daten bei einer Neuerstellung des Containers.

Nach dem ersten Laden startet `node ask.mjs` direkt mit dem aktiven Index.
Zum Prüfen des Antwortkontexts kannst du `node ask.mjs --show-context`
verwenden. Führe `node ask.mjs --reload` erneut aus, wenn sich deine Dokumente
ändern. Beim Umstieg vom früheren lokalen JSON-Cache initialisiert
`--reload` den aktiven Qdrant-Index.

Für jede Frage erstellt Ollama einen Vektor mit demselben Embedding-Modell.
Qdrant liefert bis zu drei Abschnitte anhand der Kosinusähnlichkeit. Mit
`--show-context` siehst du die Abschnitte, die `qwen3:4b` als Kontext erhält.

## Qdrant-Demo

Die Demo verwendet denselben lokalen Qdrant-Dienst. Wenn er bereits über
Docker Compose läuft, kannst du direkt `node qdrant-demo.mjs` ausführen.
Für einen separaten Demo-Container muss Port 6333 frei sein:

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

## Tests

`node test-chunks.mjs` prüft Abschnittslänge, Überlappung und ungültige
Parameter. Für einen separaten Test der PDF-Textextraktion mit `pdf-parse`
lege eine PDF mit Textschicht als `documents/schulungsplanung.pdf` ab und
führe nach `npm ci` den Befehl `node test-pdf.mjs` aus.
