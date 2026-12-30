# mathLabyrinth

Ein eigenständiges, kooperatives Rechenabenteuer für die **3.–5. Klasse**, nach dem Prinzip des Nebellabyrinths. Keine KI-Aufrufe, keine Benutzerkonten, keine Tracking- oder Serverabhängigkeit im Spiel.

## Starten

1. Repository herunterladen bzw. klonen.
2. `index.html` in Safari oder Chrome öffnen. Alle Spieldateien und Illustrationen liegen im Repository; kein Build und keine Installation erforderlich.
3. Klassenstufe, Aufgabenmix und Spielparameter im Assistenten auswählen.

Alternativ statisch hosten, z. B. lokal mit `python3 -m http.server 8000` im Repository-Verzeichnis. Über HTTPS oder localhost kann der Service Worker die Dateien offline verfügbar machen, sobald sie vollständig heruntergeladen wurden. Für das direkte Öffnen per `file://` ist kein Service Worker notwendig. Teams benötigt unabhängig davon weiterhin eine Internetverbindung.

## Spiel

- 1–2 Spieler, gemeinsame Figurenwahl; bei zwei Spielern werden neue Aufgaben im Rhythmus 3:1 zugeteilt. Spieler 1 darf Aufgaben des zweiten Spielers übernehmen.
- 5–40 Minuten pro Runde; 0–3 gemeinsame Hinweisjoker.
- Aufgabe beantworten und den freigelegten Weg erkunden. Richtige und falsche Antworten sind unterwegs nicht als solche markiert.
- Ein falscher Abzweig vom Hauptweg endet nach 1–3 weiteren Rechnungen an einer Mauer, auch wenn diese Rechnungen richtig sind. Weitere Entscheidungen innerhalb des Seitenwegs bleiben Teil dieses Seitenwegs.
- An einer Mauer zeigen die Rücktasten die Aufgaben der letzten bis zu vier Stationen. Wähle eine davon, um sie zu prüfen. Nach dem Zurückgehen kannst du auch ohne erneute Eingabe einen oder zwei Schritte weiter zurück.
- Im Tagebuch hat jeder Ort genau einen Eintrag. Tippe auf die Zahl der Versuche, um alle Antworten zu sehen. Die Karte und das Tagebuch erlauben Sprünge zu früheren Orten auf dem aktuellen Weg. Verlassene Wege bleiben zum Nachlesen erhalten.
- Wenn beide Wege von einem Ort aus bereits vollständig bis zu Mauern erkundet wurden, zeigt die App dort die bisherige Antwort und die Rückwege. Dieselbe Rechnung muss dort nicht erneut eingegeben werden. Unbekannte Abzweigungen bleiben geheim. Zurückgehen bzw. die ursprüngliche Aufgabe erneut aufrufen ist jederzeit kostenlos; verbrauchte Joker bleiben verbraucht.
- Das Labyrinth wird beim Start fest erzeugt. Die Schwierigkeit steigt auf dem Hauptweg und sinkt auf den Seitenwegen. Die Länge ist eine Schätzung anhand der gewählten Dauer (4–21 direkte Aufgaben), kein garantiertes Zeitbudget. Der Timer beendet die Runde ohne einen erfundenen Erfolg.
- Ein kopierbarer Markdown-Bericht enthält Ergebnisse, Erstantworten, Korrekturen, Rechnungen, Rechenwege, Zeit und Teamstatistik. Der Spielstand wird soweit möglich lokal im Browser gespeichert. Beim Löschen der Browserdaten geht er verloren.

## Aufgabenassistent

| Art | Konfiguration |
| --- | --- |
| Potenzen | 0–100 % |
| Addition | 0–100 %, Operanden bis zwei oder drei Stellen |
| Subtraktion | 0–100 %, Operanden bis zwei oder drei Stellen |
| Multiplikation | 0–100 %, kleines/großes Einmaleins oder beides |
| Division | 0–100 %, klein (Dividend bis 100)/groß (bis 999) oder beides |
| Klammerrechnung | optional, 0–100 %, Potenz und Punkt-vor-Strich |

Die Anteile ergeben zusammen 100 %. Klassenstufen 3, 4 und 5 bieten anpassbare Voreinstellungen. Der gewichtete Generator nähert die Verteilung auf dem Hauptweg und den Seitenwegen an; kurze Runden und wiederholte Aufgaben können von den Sollwerten abweichen. 0 % schaltet einen Typ vollständig aus. Keine negativen Ergebnisse oder Zwischenergebnisse; Division ohne Rest. Komplexe Aufgaben verlangen einen Rechenweg. Die App bewertet das numerische Ergebnis; freie Rechenwege werden für die Besprechung dokumentiert, aber nicht semantisch geprüft.

## Architektur und Tests

- `engine.js`: gewichteter Aufgabengenerator, fester gerichteter Labyrinthgraph, Zustandsübergänge und Statistik.
- `app.js`, `index.html`, `style.css`: kompakte Browser-Oberfläche, Assistent, Rechentagebuch, Karte und Bericht.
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
