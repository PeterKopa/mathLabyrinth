# mathLabyrinth

Ein eigenständiges, kooperatives Rechenabenteuer für die **3.–5. Klasse**, nach dem Prinzip des Nebellabyrinths. Keine KI-Aufrufe, keine Benutzerkonten, keine Tracking- oder Serverabhängigkeit im Spiel.

## Starten

1. Repository herunterladen bzw. klonen.
2. `index.html` in Safari oder Chrome öffnen. Alle Spieldateien und Illustrationen liegen im Repository; kein Build und keine Installation erforderlich.
3. Klassenstufe, Aufgabenmix und Spielparameter im Assistenten auswählen.

Alternativ statisch hosten, z. B. lokal mit `python3 -m http.server 8000` im Repository-Verzeichnis. Über HTTPS oder localhost kann der Service Worker die Dateien offline verfügbar machen, sobald sie vollständig heruntergeladen wurden. Für das direkte Öffnen per `file://` ist kein Service Worker notwendig. Teams benötigt unabhängig davon weiterhin eine Internetverbindung.

## Spiel

- Die Spielanleitung auf der Startseite und während der Runde enthält Beispiele für Aufgaben und Rechenwege.
- Allein oder zu zweit spielen. Bei zwei Spielern werden neue Aufgaben im Rhythmus 3 zu 1 zugeteilt. Spieler 1 darf Aufgaben des zweiten Spielers übernehmen.
- Rechnet und drückt „Nebel lichten“. Ihr seht eine Richtung. Die Zahl der weiteren Aufgaben bis zur Mauer wird pro Abzweig aus dem gewählten Bereich ausgelost. Bei einem erneuten Besuch bleibt sie gleich.
- Nach einer richtigen Antwort prüft die App den bisherigen Weg beider Spieler. Ist noch ein früherer Fehler offen, erscheint sofort „Prüft gemeinsam eure früheren Rechnungen.“ Der kostenlose Hinweis verrät weder Ort noch Lösung. Pro Station zählt der letzte Versuch. Verlassene Wege zählen nicht.
- Das **Wegbuch** vereint Karte und Tagebuch. Es zeigt Richtungen, besuchte Orte, Mauern und alle Versuche mit Rechenwegen. Tippt auf ↶, um direkt zu einer früheren Aufgabe zu springen. Auch mehrere Schritte zurück kosten keinen Joker. Sind beide Wege von einem Ort bis zur Mauer erkundet, könnt ihr von dort weiter zurückgehen, ohne dieselbe Aufgabe erneut einzugeben.
- **0 bis 3 gemeinsame Joker**. Beim Rechnen zeigt ein Joker die Schritte zur aktuellen Aufgabe. Den letzten Schritt rechnet ihr selbst. An der Mauer zeigt ein Joker die Rechnung und eure Antwort am falschen Abzweig. Ihr könnt direkt dorthin zurückspringen.
- Über **Zahlenbereich** könnt ihr während der Runde die Klassenstufe und Zahlenbereiche ändern. Die Änderung gilt für neue Aufgaben. Auf Wunsch ersetzt ihr auch die offene Aufgabe und löscht deren Entwurf. Bereits beantwortete Aufgaben und Aufgaben mit Joker bleiben erhalten.
- **Abbrechen** führt nach Bestätigung zur Auswertung. Der Spielname oben links führt zur Startseite. Während des Spiels müsst ihr das Verlassen ohne Auswertung bestätigen.
- Über den kopierbaren Spielbericht könnt ihr Antworten, Rechenwege, Fehler, Korrekturen und die Teamstatistik nachlesen. Die App speichert die Runde nach Möglichkeit im Browser. Löschen der Browserdaten entfernt den Spielstand.

### Aufgaben bis zur Mauer

| Stufe | Weitere Aufgaben |
| --- | --- |
| Leicht | 0 bis 1 |
| Mittel | 0 bis 2 |
| Schwer | 1 bis 2 |
| Sehr schwer | 0 bis 3 |

Die Stufe beeinflusst nur die Länge der Sackgassen. Die Klassenstufe und der Aufgabenmix bleiben unabhängig davon.

### Zeit und Schwierigkeit

Die Uhr läuft ab dem Betreten des Labyrinths **5 bis 40 Minuten**, auch im Wegbuch und in Menüs. Die Strecke wächst bei Bedarf. Der Hauptweg wird im Lauf der Zeit schwerer, auf Nebenwegen werden die Aufgaben leichter.

Kurz vor Schluss öffnet die nächste richtige Antwort auf dem Hauptweg den Ausgang, wenn sie einen neuen Weg freilegt. Das Zeitfenster beträgt 125 % der typischen Dauer der letzten Aufgaben, mindestens 12 Sekunden, höchstens 90 Sekunden und höchstens 10 % der Spielzeit. Bei **0:00** bleibt die offene Aufgabe mit euren Eingaben stehen. Rechnet ohne Zeitdruck weiter und drückt „Abgeben“. Die letzte Antwort zählt, auch wenn sie erst nach Ablauf kommt. Der Bericht zeigt die tatsächliche Spielzeit. Ihr könnt weiterhin Joker nutzen und das Wegbuch lesen. Zurückgehen und Austauschen der Aufgabe sind jetzt gesperrt. Nach der Abgabe folgt direkt die Auswertung, ohne einen weiteren Weg oder einen nachträglichen Sieg. Ist keine Aufgabe offen, etwa an einer Mauer, erscheint die Auswertung sofort.

### Rechenweg

Bei schweren Aufgaben ist der Rechenweg Pflicht. Mit **A− / A+** lassen sich Schrift und Schreibfläche in vier Stufen anpassen. Am Computer lässt sich das Feld auch am unteren Rand ziehen. Beispiel für **24 × 13** mit dem Ergebnis **312** im Ergebnisfeld.

```text
24 × 10 = 240
24 × 3 = 72
240 + 72 = 312
```

Eine Rechnung je Zeile. Möglich sind auch `*`, `:`, `/`, Klammern und Potenzen wie `2^5` oder `2⁵`. Die App prüft Gleichungen und vergleicht den letzten Schritt mit der eingegebenen Antwort. Auch eine passende Umkehraufgabe bei der Division ist möglich. Fehler im Rechenweg zählen wie ein falsches Ergebnis. Im Spiel werden nur Formatprobleme direkt gemeldet. Die Prüfung versteht keine Erklärungen in Worten und kann nicht beurteilen, ob jeder Zwischenschritt für die Aufgabe sinnvoll ist.

## Aufgabenassistent

| Art | Konfiguration |
| --- | --- |
| Potenzen | 0–100 % |
| Addition | 0–100 %, Operanden bis zwei oder drei Stellen |
| Subtraktion | 0–100 %, Operanden bis zwei oder drei Stellen |
| Multiplikation | 0–100 %, kleines/großes Einmaleins oder beides |
| Division | 0–100 %, klein (Dividend bis 100)/groß (bis 999) oder beides |
| Klammerrechnung | optional, 0–100 %, Potenz und Punkt-vor-Strich |

Die Anteile ergeben zusammen 100 %. Klassenstufen 3, 4 und 5 bieten anpassbare Voreinstellungen. Der gewichtete Generator nähert die Verteilung auf dem Hauptweg und den Seitenwegen an; kurze Runden und wiederholte Aufgaben können von den Sollwerten abweichen. 0 % schaltet einen Typ vollständig aus. Keine negativen Ergebnisse oder Zwischenergebnisse; Division ohne Rest.

## Architektur und Tests

- `engine.js`: gewichteter Aufgabengenerator, mitwachsendes Labyrinth, Zustandsübergänge und Statistik.
- `math.js` prüft Rechnungen und erzeugt die Schritte für den Rechenjoker.
- `app.js`, `index.html`, `style.css`: kompakte Browser-Oberfläche, Assistent, Wegbuch und Bericht.
- `assets/scenes.jpg`: sechs lokal gespeicherte, eigens erstellte Abenteuerillustrationen.
- `sw.js`: optionaler Offline-Cache beim statischen Hosting.
- `tests/engine.test.js`: Regressionstests für die Spielmechanik (Node.js 18+).

```sh
npm test
```

Optionale reale Browsertests mit Chromium und WebKit (WebKit ist nicht identisch mit der ausgelieferten Safari-App):

```sh
npm install
npx playwright install chromium webkit
npm run test:browser
```

Die Laufzeit-App selbst hat keine npm-Abhängigkeiten. Browserziel: aktuelle Safari- und Chrome-Versionen. Die Spiellogik ist komplett clientseitig; die im Speicher enthaltenen Lösungen sind nicht gegen absichtliche Manipulation mittels Entwicklerwerkzeugen geschützt. Die Bilder sind eigene KI-generierte Illustrationen; die Spielfiguren werden als auswählbare Emojis darüber dargestellt.
