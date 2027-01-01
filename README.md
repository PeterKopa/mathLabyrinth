# mathLabyrinth

[**mathLabyrinth online spielen**](https://mathlabyrinth.poisedlilac32.chatgpt.site)

Die Spielseite ist öffentlich. Alle mit dem Link können spielen. Spielstände bleiben im jeweiligen Browser.

Ein eigenständiges, kooperatives Rechenabenteuer für die **3.–5. Klasse**, nach dem Prinzip des Nebellabyrinths. Keine KI-Aufrufe, keine Benutzerkonten, keine Tracking- oder Serverabhängigkeit im Spiel.

[Neueste Offline-Version herunterladen](https://github.com/PeterKopa/mathLabyrinth/releases/latest)

## Starten

1. Repository herunterladen bzw. klonen.
2. `index.html` in Safari oder Chrome öffnen. Alle Spieldateien und Illustrationen liegen im Repository; kein Build und keine Installation erforderlich.
3. Klassenstufe, Aufgabenmix und Spielparameter im Assistenten auswählen.

Alternativ statisch hosten, z. B. lokal mit `python3 -m http.server 8000` im Repository-Verzeichnis. Über HTTPS oder localhost kann der Service Worker die Dateien offline verfügbar machen, sobald sie vollständig heruntergeladen wurden. Für das direkte Öffnen per `file://` ist kein Service Worker notwendig. Teams benötigt unabhängig davon weiterhin eine Internetverbindung.

## Schnellstart für verschiedene Runden

Öffnet in Schritt 3 **Rätsel, Schlussphase und Schwierigkeit**. Die Auswahl wird beim Start auf diesem Gerät gespeichert.

- **Zwischenrätsel** sind freiwillig. Für eine reine Rechenrunde wählt **Aus – nur rechnen**. Dann bleibt auch der Rucksack ausgeblendet.
- **Schlussphase** ist anfangs aus. Wählt bei Bedarf eine oder zwei Minuten für die Fehlersuche nach Ablauf der Spielzeit.
- **Schwierigkeit** steigt wie bisher mit der Spielzeit. Bei **Passt sich an** schaut das Spiel zusätzlich je Rechenart auf bisherige Erstversuche der Gruppe in dieser Klasse. Nach drei richtigen Erstversuchen in Folge ohne Joker bevorzugt es anspruchsvollere Aufgaben. Bei zwei Fehlern oder Hilfen unter den letzten vier Erstversuchen bevorzugt es leichtere Aufgaben. Das gilt für neue Aufgaben auf dem Hauptweg, die ihr noch nicht gesehen habt. Der Aufgabenmix, eure Zahlenbereiche und die Klassenstufe bleiben erhalten. Im gezielten Training hat der Trainingsplan Vorrang.

## Spiel

- Das Ergebnisfeld ist sofort bereit, auch nach einem Schritt zurück oder einer Übernahme. Bei Teamaufgaben startet ihr im ersten Feld. Beim Zurückgehen stehen die letzten Eingaben einschließlich Rest schon in den Feldern. Mit „Antwort beibehalten“ oder „Antworten beibehalten“ schickt ihr sie noch einmal ab. Ihr könnt sie auch direkt ändern. Die Schaltfläche verrät weder die Lösung noch die Richtung. Jede Abgabe steht weiterhin im Rechentagebuch.
- Neue Rechnungen wiederholen keine der letzten zehn neu gestellten Aufgaben. Beide Teile einer Teamaufgabe zählen einzeln. Bei Plus und Mal zählen auch vertauschte Zahlen als Wiederholung. Beim Zurückgehen bleibt die alte Aufgabe erhalten.
- Wählt ein Labyrinth aus. Neben dem Nebellabyrinth gibt es Dschungel, Pyramide und Zauberwald. Alle Bilder liegen lokal im Spiel.
- Bei zwei Spielern ist jede fünfte neue Station eine **Teamaufgabe**. Ihr könnt auch jede dritte oder achte wählen oder sie ausschalten. Beide Teile verwenden dieselbe Rechenart. Das Spiel sucht Aufgaben derselben Schwierigkeitsstufe und bevorzugt ähnliche Stellenzahlen und Überträge. Sind durch die letzten zehn Aufgaben nur wenige Rechnungen übrig, nimmt es das ähnlichste verfügbare Paar. Jeder rechnet einen Teil, dann drückt ihr **Gemeinsam abgeben**. Ihr könnt mit demselben Joker beide Rechenhilfen öffnen. Das Wegbuch zeigt beide Rechnungen.

- Die Spielanleitung auf der Startseite und während der Runde enthält Beispiele für Aufgaben und Rechenwege.
- Bei zwei Spielern gibt es im dritten Schritt einen **Regler für die Aufgabenverteilung**. Standardmäßig wechselt ihr euch ab (50/50). Bei 75/25 erhält Spieler 1 drei von vier neuen Einzelaufgaben. Die Anteile lassen sich von 0 bis 100 % einstellen und werden mit der Konfiguration gespeichert.
- Bei Einzelaufgaben können beide jederzeit übernehmen. Die Eingaben bleiben beim Wechsel stehen. Für den Bericht zählt, wer die Antwort abgibt. Übernahmen und neue Versuche am selben Ort verändern die Reihenfolge der nächsten Aufgaben nicht. Spielt ihr allein, entfällt der Regler.
- Rechnet und drückt „Nebel lichten“. Ihr seht eine Richtung. Die Zahl der weiteren Aufgaben bis zur Mauer wird pro Abzweig aus dem gewählten Bereich ausgelost. Bei einem erneuten Besuch bleibt sie gleich.
- Erst an der Mauer erscheint „Prüft gemeinsam eure früheren Rechnungen.“ Beim Zurückgehen verschwindet der Hinweis. Er kostet keinen Joker und verrät weder Ort noch Lösung. Ihr könnt das Wegbuch jederzeit selbst öffnen.
- Das **Wegbuch** zeigt alle besuchten Stationen im Labyrinth. Die Fahne markiert den Start, der gelbe Ring euren Standort. Gold zeigt euren aktuellen Weg, Grau die früheren Wege. Eine Mauer markiert eine besuchte Sackgasse. Jede Station kann nach links, geradeaus oder nach rechts weiterführen. Die Richtung verrät keine Lösung.
- Verschiebt die Karte mit der Maus oder dem Finger. Mit **Alles** seht ihr die ganze Strecke, mit **Standort** findet ihr zurück zu eurer Figur. Tippt auf eine Station für die Rechnung und die bisherigen Antworten. Unter **Alle Einträge** findet ihr das vollständige Tagebuch. Die Karte bleibt nach der Runde in der Auswertung verfügbar.
- Mit ↶ könnt ihr kostenlos zu einem früheren Ort auf dem aktuellen Weg zurückspringen. Sind beide Wege von einem Ort bis zur Mauer erkundet, könnt ihr weiter zurückgehen, ohne dieselbe Aufgabe erneut einzugeben.
- **0 bis 3 gemeinsame Joker**. Beim Rechnen zeigt ein Joker die Schritte zur aktuellen Aufgabe. Den letzten Schritt rechnet ihr selbst. An der Mauer zeigt ein Joker die Rechnung und eure Antwort am falschen Abzweig. Ihr könnt direkt dorthin zurückspringen.
- Mit **Ins Rechenblatt übernehmen** fügt ihr die Jokerhilfe direkt ein. Ihr könnt eigene Notizen behalten und den Text anhängen. Vor dem Ersetzen fragt das Spiel nach.
- **Rechenweg kopieren** übernimmt alle angezeigten Schritte mit Zeilenumbrüchen und Fragezeichen. Fügt den Text ins Rechenfeld ein und ersetzt das Fragezeichen durch eure Lösung. Die Prüfung versteht auch Sätze wie „Zerlege 249 in 240 + 9.“ An der Mauer gibt es **Hinweis kopieren**. Falls der Browser nicht direkt kopieren kann, markiert die App den Text zum Kopieren.
- **Joker · gratis** öffnet eine bereits bezahlte Hilfe ohne weiteren Verbrauch. Das gilt für beide Spieler, beim Zurückgehen und nach dem Neuladen, auch mit 0 Jokern. Eine Rechenhilfe gilt für die jeweilige Station. Eine Abzweighilfe gilt für denselben falschen Abzweig, auch wenn ihr an einer anderen Mauer landet. Die beiden Hilfen zählen getrennt.
- Über **Zahlenbereich** könnt ihr während der Runde die Klassenstufe und Zahlenbereiche ändern. Die Änderung gilt für neue Aufgaben. Auf Wunsch ersetzt ihr auch die offene Aufgabe und löscht deren Entwurf. Bereits beantwortete Aufgaben und Aufgaben mit Joker bleiben erhalten.
- **Abbrechen** führt nach Bestätigung zur Auswertung. Der Spielname oben links führt zur Startseite. Während des Spiels müsst ihr das Verlassen ohne Auswertung bestätigen.
- Über den kopierbaren Spielbericht könnt ihr Antworten, Rechenwege, Fehler, Korrekturen und die Teamstatistik nachlesen. Die App speichert die Runde nach Möglichkeit im Browser. Löschen der Browserdaten entfernt den Spielstand.

### Rucksack und Zwischenstationen

In jeder der vier Welten gibt es 24 Orte. Ihr seht jeden Ort einmal, bevor sich die Namen wiederholen. Auf dem Rückweg bleibt die Station dieselbe.

Es gibt zehn Gegenstände mit jeweils vier Rätseln. Zu Seil, Schlüssel, Laterne und Kompass kommen Leiter, Eimer, Lupe, Schaufel, Kanu und Feder. In euren Rucksack passen zwei Dinge. Das Spiel wählt bevorzugt Gegenstände und Fragen, die noch nicht oder am längsten nicht vorkamen. Bei vollem Rucksack kann nach einem übersprungenen Rätsel ein Werkzeug wechseln.

Am vierten neuen Aufgabenort und danach alle sechs neuen Orte könnt ihr das passende Werkzeug wählen. Probiert es erneut oder rechnet direkt weiter. Auch auf einem Nebenweg gibt es Rätsel. Jede gelöste Zwischenstation bringt einmalig einen Stern und füllt höchstens einen freien Jokerplatz auf. Bei null eingestellten Jokern bleibt es beim Stern. Die Zeit vom Öffnen bis zum Schließen zählt zur Spielzeit. Sie erscheint separat unter **Rätsel** und wird von der Antwortzeit der Rechenaufgabe abgezogen.

Die Schatzkammer und der Bericht zählen jedes angebotene Rätsel nur einmal. Unter **Geöffnet** seht ihr, wie viele davon ihr euch angesehen habt. Wer keinen Gegenstand auswählt, überspringt das Rätsel. **Versucht und offen** heißt, dass ihr mindestens einen Gegenstand ausprobiert habt und das Rätsel ungelöst blieb. Jeder falsche Griff zählt als Fehlversuch, auch wenn ihr das Rätsel danach löst. **Gelöst**, **Übersprungen** und **Versucht und offen** ergeben zusammen die Anzahl der Angebote. Ältere Spielstände enthalten keine Angaben zum Öffnen und zu Fehlversuchen.

### Auswertung und Trainingsrunde

Vier aufklappbare Bereiche zeigen eure **Schatzkammer**, die **Spielstatistik**, die **Fehleranalyse** und das **Rechentagebuch**. Ihr könnt sofort noch einmal spielen, mit neuen Einstellungen starten oder Fehler trainieren. Wenn ihr den Bericht behalten möchtet, kopiert oder speichert ihn vor dem Start der neuen Runde.

- Die Fehleranalyse zeigt den Antwortverlauf pro Station und Teilaufgabe in einem Eintrag. Gleiche Hinweise erscheinen einmal. Alle Versuche stehen weiterhin im Rechentagebuch. Sie nennt erst nach dem Spiel mögliche Erklärungen für falsche Antworten. Sie erkennt unter anderem verwechselte Zeichen, Zahlendreher, fehlende Überträge, Abweichungen von eins bis fünf und Fehler bei Potenzen oder Klammern. Mehrere Rechenwege können zum selben Ergebnis führen. Die Hinweise sind Vermutungen und beeinflussen keine Belohnung.
- Unter **Spielstatistik → Hier hast du länger nachgedacht** stehen richtige Einzelaufgaben ab zehn Sekunden und dem 1,5-Fachen des persönlichen Medians. Pro Person und Rechenart zählen mindestens drei richtige Erstversuche ohne Joker. Die Zeiten schließen Lesen und Menüs ein. Die Zeit im Rätsel wird abgezogen.
- „Fehler trainieren“ verwendet neue Aufgaben derselben Rechenart mit möglichst ähnlicher Schwierigkeit. Die Klassenstufe, die Zahlenbereiche, die Dauer und die Teamregeln bleiben erhalten. Auch korrigierte Fehler und Aufgaben mit Joker zählen. Ohne passende Aufgabe bleibt die Schaltfläche inaktiv.
- Von 20 neuen Stationen üben 12 solche Aufgaben (60 %), 5 orientieren sich an längeren Rechnungen (25 %) und 3 an bereits gelösten Aufgaben (15 %). Eine Teamstation zählt einmal. Fehlt eine Gruppe, teilen sich die übrigen ihren Anteil im gleichen Verhältnis. Für längere Rechnungen zählen richtige Einzelaufgaben ohne Hilfe ab dem 1,5-Fachen des Zeitmedians derselben Rechenart. Im Training gilt dieser Mix anstelle der normalen Gewichtung.
- „Noch einmal spielen“ startet mit leeren Zählern und denselben Einstellungen. Im Training bleibt dabei auch die Aufteilung erhalten. Alle Berechnungen laufen lokal im Browser.

### Schatzkammer und Spielbericht

Die Schatzkammer öffnet sich bei einem Sieg, nach Zeitablauf und beim bestätigten Abbruch mit Auswertung. Wer über den Spielnamen die Runde ausdrücklich löscht, verwirft den Spielstand.

Die Schatzkammer zeigt für jede Medaille die Rechnung mit Lösung, den Ort, die Schwierigkeit, den Versuch, die Rechenzeit und die Jokerhilfe. Während der Runde bleiben die Belohnungen verborgen.

Pro Station zählt nur die erste vollständig richtige Abgabe. Bei einer Teamaufgabe müssen beide Antworten gleichzeitig stimmen. Dann erhält das Team eine gemeinsame Medaille für die schwierigere der beiden Aufgaben. Zurückgehen oder Neuladen bringt keine weitere Chance.

| Schwierigkeit | Beispiel für Klasse 5 | 1. Versuch | 2. Versuch | Ab 3. Versuch | Jokerfund |
| --- | --- | ---: | ---: | ---: | ---: |
| Sehr leicht | 8 × 10 | 5 % | 3 % | 1 % | 5 % |
| Leicht | 7 × 9 | 15 % | 9 % | 3 % | 10 % |
| Mittel | 23 × 6 | 30 % | 18 % | 9 % | 18 % |
| Schwer | 266 × 3 | 100 % | 100 % | 100 % | 28 % |
| Sehr schwer | 249 × 13 | 100 % | 100 % | 100 % | 40 % |

Eine Division ohne Rest ist so schwer wie ihre passende Malaufgabe. Mit Rest steigt die Schwierigkeit um eine Stufe bis höchstens „Sehr schwer“. Für die Schwierigkeit zählen die Klasse beim Erstellen der Aufgabe, die Rechenart und die Zahlen, bei Plus und Minus auch die Überträge. Klammeraufgaben mit Potenzen sind schwer, mit zusätzlicher Subtraktion sehr schwer. Die Zeit beeinflusst die Medaillenchance nicht. In Klasse 3 ist 29 + 8 leicht, 82 + 60 und 6 × 7 sind mittel. Bei 26 + 75 und 56 + 77 gibt es zwei Überträge. Beide zählen als schwer und bringen bei richtiger Lösung sicher eine Medaille.

- 🥇 **Gold** gibt es für den ersten Versuch ohne Joker.
- 🥈 **Silber** gibt es für den zweiten Versuch ohne Joker.
- 🥉 **Bronze** gibt es ab dem dritten Versuch oder wenn ein Joker bei der Aufgabe oder am zugehörigen Abzweig geholfen hat.

**Zufällige Jokerfunde** füllen nur leere Plätze bis zum eingestellten Vorrat auf. Eine neue Station muss beim ersten Versuch ohne Joker gelöst werden. Ein Fund erscheint erst zwei bis vier neue Stationen später, damit ihr die Bewertung nicht direkt ablesen könnt. Es kann jeweils nur ein Fund unterwegs sein.

### Abzeichen

- **Fehlerdetektiv** gibt es für jede zunächst falsche Teil- oder Einzelaufgabe, die dieselbe Person ohne Joker und ohne Spielerwechsel selbst korrigiert.
- **Spürnase** gibt es für drei selbstständige Korrekturen in einer Runde.
- **Trainingsstar** gibt es für drei eigene Aufgaben aus der Fehler- und Jokergruppe, die im Training beim ersten Versuch ohne Hilfe gelingen.
- **Blitzrechner** gibt es für fünf kleine Malaufgaben beim ersten Versuch ohne Joker in zusammen unter 20 Sekunden. Es zählen die eigenen Einzelaufgaben. Andere Rechenarten dürfen dazwischenliegen. Von allen passenden Fünfergruppen zählt die schnellste pro Person. Die Statistik zeigt ihre Zeit und Aufgabennummern auch ohne Abzeichen.
- **Rechenserie** – Jede Person erhält das höchste erreichte Abzeichen. Ab 10 richtigen Aufgaben in Folge gibt es 🥉 Rechentalent, ab 20 🥈 Rechenprofi, ab 30 🥇 Rechenmeister und ab 50 💎 Mathelegende. Jeder Fehler beendet die eigene Serie. Eine richtige Korrektur zählt mit. Schon gelöste Aufgaben zählen beim Wiederholen kein zweites Mal. Die Auswertung zeigt auch kürzere Serien an.
- **Potenzmeister** gibt es für drei Potenzaufgaben, die beim ersten Mal stimmen.
- **Rätselprofi** bekommt ihr einmal pro Runde für drei gelöste Rätsel an verschiedenen Stationen.
- **Teamhelden** gibt es, wenn beide Teile einer Teamaufgabe beim ersten Versuch stimmen.
- **Jokersparer** gibt es, wenn ihr mit verfügbaren Jokern mindestens eine Aufgabe bearbeitet und ohne Jokerhilfe bis zum Ausgang oder Zeitende spielt.


Die Auswertung zeigt für jede Rechenart und Person, wie viele erste Antworten stimmten und wie lange die erste Abgabe im Mittel dauerte. Bei Teamaufgaben zählt für beide Teile die gemeinsame Zeit. Pausen und ältere Antworten ohne Zeitangabe gehen nicht in die Zeitmessung ein. Die Joker zählen für die ganze Gruppe. Erneutes Öffnen ist kostenlos. Ihr seht außerdem Übernahmen, eigene Korrekturen und Aufgaben zum Üben. Der Bericht enthält die Funde und den tatsächlichen Verbrauch, auch wenn unterwegs Joker nachgefüllt wurden.


### Aufgaben bis zur Mauer

| Stufe | Weitere Aufgaben |
| --- | --- |
| Leicht | 0 bis 1 |
| Mittel | 0 bis 2 |
| Schwer | 1 bis 2 |
| Sehr schwer | 0 bis 3 |

Die Stufe beeinflusst nur die Länge der Sackgassen. Die Klassenstufe und der Aufgabenmix bleiben unabhängig davon.

### Zeit und Schwierigkeit

Die Zeitübersicht ordnet jeden Abschnitt nur einmal zu. Eine neue Aufgabe zählt als Rechenzeit. Die Zeit bei bereits beantworteten Aufgaben steht unter „Erneutes Rechnen und Prüfen“. Unter „Mauern und Rückwege“ zählt die Zeit an einer Mauer oder einem vollständig erkundeten, geschlossenen Weg. Zeiten aus älteren Spielständen, die schon zusammengefasst waren, lassen sich rückwirkend nicht trennen. Das Wegbuch, die Jokerfenster und andere Menüs haben eigene Zeiten. Aktive Spielzeit und Pausen ergeben zusammen die Gesamtdauer. Für frühere Spielstände kann Zeit ohne Aufteilung übrig bleiben.

Die Antwortzeit pro Aufgabe umfasst weiterhin die Zeit von der Anzeige bis zur Abgabe einschließlich geöffneter Menüs. Pausen und die Zeit im Rätsel werden abgezogen. Sie ist eine eigene Messung. Neben dem Durchschnitt steht der Median der Erstversuche. Er ist der mittlere Wert der sortierten Zeiten, bei gerader Anzahl der Durchschnitt der beiden mittleren Werte.

Die Uhr läuft ab dem Betreten des Labyrinths **5 bis 40 Minuten**, auch im Wegbuch und in Menüs. Die Strecke wächst bei Bedarf. Der Hauptweg wird im Lauf der Zeit schwerer, auf Nebenwegen werden die Aufgaben leichter.

Mit **Pause** könnt ihr die Uhr pro Unterbrechung bis zu fünf Minuten anhalten. Die Aufgabe bleibt verdeckt und eure Eingaben bleiben erhalten. Ihr könnt vorher weiterspielen oder die Uhr nach fünf Minuten automatisch weiterlaufen lassen.

Kurz vor Schluss öffnet die nächste richtige Antwort auf dem Hauptweg den Ausgang, wenn sie einen neuen Weg freilegt. Das Zeitfenster beträgt 125 % der typischen Dauer der letzten Aufgaben, mindestens 12 Sekunden, höchstens 90 Sekunden und höchstens 10 % der Spielzeit. Bei **0:00** bleibt die offene Aufgabe mit euren Eingaben stehen. Rechnet ohne Zeitdruck weiter und drückt „Abgeben“. Die letzte Antwort zählt, auch wenn sie erst nach Ablauf kommt. Der Bericht zeigt die tatsächliche Spielzeit. Ihr könnt weiterhin Joker nutzen und das Wegbuch lesen. Zurückgehen und Austauschen der Aufgabe sind jetzt gesperrt. Normalerweise folgt nach der Abgabe die Auswertung. An einer Mauer endet die reguläre Zeit direkt bei 0:00.

### Schlussphase

Habt ihr die Schlussphase eingeschaltet und sind noch Fehler auf eurem aktuellen Weg offen, startet die Zusatzzeit nach der letzten Abgabe oder direkt an der Mauer. Ihr seht eure letzten Antworten mit der neuesten Station oben. Welche Rechnung zu prüfen ist, bleibt geheim. Verlassene Nebenwege spielen keine Rolle. Ändert eine Station und wählt **Prüfen**. Richtige Teilantworten bleiben erhalten. Die Zeit läuft auch beim Neuladen weiter. Es gibt keine neuen Aufgaben, Joker oder Pausen in dieser Phase. Sind alle offenen Fehler behoben, öffnet sich der Ausgang. Sonst geht es nach Ablauf in die Schatzkammer.

Die Fehleranalyse in der Auswertung nennt jetzt auch mögliche ausgelassene Stellenwerte und Abweichungen um 10 oder 100. Das sind Hinweise zum Nachrechnen. Die tatsächliche Ursache lässt sich aus einem Ergebnis allein nicht ablesen.

### Rechenweg

Ihr könnt Rechenwege wie im Heft oder in einer Zeile schreiben. Das Feld ist freiwillig und bei schweren Einzelaufgaben schon offen. Es wächst bis auf zehn Zeilen mit. Das Schreibfeld, das Wegbuch und die Auswertung zeigen kariertes Papier. Jedes Zeichen und jedes Leerzeichen belegt ein Kästchen. Über **Karo** könnt ihr das Raster abschalten. Die App merkt sich die Einstellung auf dem Gerät. Mit **A− / A+** ändert ihr Schrift, Kästchen und Feldgröße. Auch ohne Raster hält eine feste Zeichenbreite die Spalten untereinander. Im Markdown-Bericht stehen die Rechnungen deshalb in eigenen Textblöcken.

**Plus und Minus** könnt ihr in Schritten rechnen oder untereinander schreiben. Schreibt den Übertrag als eigene Zeile oder mit der Beschriftung `Übertrag: 1`. Auch das Ergänzen von 47 bis 83 ist möglich.

```text
 11
 68
+57
---
125

 83
-47
 1
---
 36
```

**Mal** geht mit `·`, `×`, `x` oder `*`. Die Teilergebnisse können mit der Einerstelle oder der Zehnerstelle beginnen. Bei 24 · 13 könnt ihr 240 als verschobene 24 schreiben. Die Prüfung erkennt die Stelle an der Reihenfolge der Teilprodukte. Sie misst keinen Abstand in Leerzeichen.

```text
24 · 13
-------
    24
     72
   ----
    312
```

**Geteilt** geht mit `:`, `/` oder `÷`. Bei der schriftlichen Division prüft die App auch die Zwischenschritte. Die Probe darf in einer eigenen Zeile stehen.

```text
156 : 3 = 52
-15
---
  06
  -6
  --
   0

Probe: 52 · 3 = 156
```

Standardmäßig gehen Divisionen ohne Rest auf. Ab Klasse 4 könnt ihr im Aufgabenmix oder unter **Zahlenbereich → Divisionsaufgaben → Mit Rest** Aufgaben mit Rest auswählen. Tragt Ergebnis und Rest in die beiden Felder ein. Beide zählen für den Weg. Im Rechenweg könnt ihr zum Beispiel `158 : 3 = 52 Rest 2` oder `158 : 3 = 52 R 2` schreiben und mit `Probe: 52 · 3 + 2 = 158` kontrollieren.

**Potenzen und Klammern** in Klasse 5 gehen mit hochgestellten Ziffern, `2^5`, `2**5` oder `2 hoch 5`. Gleichwertige Rechenschritte können mit einem Gleichheitszeichen beginnen.

```text
(8 + 2³) · 4
= (8 + 8) · 4
= 16 · 4
= 64
Ergebnis: 64
```

**Nur die Antwort bestimmt den Weg.** Bei 47 × 3 zählt 141 auch dann als richtig, wenn die letzte Zeile `120 + 21 = 141` fehlt. Erst in der Auswertung und im Bericht seht ihr die Einschätzung des Rechenwegs.

- **Rechenschritte stimmen** bedeutet, dass die erkannten Rechnungen stimmen und zur Eingabe passen.
- **Potenz prüfen** erklärt zum Beispiel, warum bei `2^5` die Rechnung `2 × 5 = 10` nicht passt.
- **Bezug zur Aufgabe unklar** erscheint zum Beispiel bei `3237 + 0 = 3237` zur Aufgabe `249 × 13`. Auch ein ungewöhnlicher Lösungsweg kann so markiert werden.
- **Nicht vollständig geprüft** bedeutet, dass die Angabe fehlt, unklar ist oder sich nicht mit der Eingabe abgleichen lässt.
- **Rechenfehler** zeigt die Zeilen mit einer erkannten falschen Rechnung.

Die App versteht keine freien Erklärungen und kann nicht sicher beurteilen, ob jeder Rechenschritt wirklich zur Aufgabe gehört.

## Aufgabenassistent

Wählt für jede sichtbare Rechenart eine Zahl von 0 bis 100. Die Vorschau zeigt sofort den Anteil im Spiel. Ihr müsst die Werte nicht selbst auf 100 bringen.

| Eure Eingabe | Verteilung im Spiel |
| --- | --- |
| 20 Addition, 30 Division | 40 % Addition, 60 % Division |
| 80 Addition, 80 Division | je 50 % |
| nur 10 Multiplikation | 100 % Multiplikation |

Mit 0 schaltet ihr eine Rechenart aus. Mindestens eine muss eingeschaltet bleiben. Die Vorschau und der Bericht runden auf eine Nachkommastelle und ergeben zusammen 100 %. Der Aufgabengenerator verwendet das genaue Verhältnis. In kurzen Runden kann die Zahl der Aufgaben je Rechenart abweichen.

| Klasse | Rechenarten | Zahlenbereiche |
| --- | --- | --- |
| 3 | Addition, Subtraktion, Multiplikation, Division | Plus und Minus bis 1.000, kleines Einmaleins und passende Umkehraufgaben |
| 4 | Alle vier Grundrechenarten | Auch zweistellige Faktoren, Teiler bis 10 |
| 5 | Alle vier Grundrechenarten, Potenzen und Klammeraufgaben mit Potenzen | Auch größere Faktoren und Teiler |

Die Auswahl für die Grundschule orientiert sich am [bayerischen LehrplanPLUS für Mathematik 3/4](https://www.lehrplanplus.bayern.de/fachlehrplan/grundschule/3/mathematik). Die feinere Abstufung der Zahlenbereiche zwischen Klasse 3 und 4 ist eine Spieleinstellung. Für Plus und Minus könnt ihr jeweils zwei- oder dreistellige Zahlen wählen. Die Auswahl für kleine, große oder gemischte Mal- und Geteiltaufgaben erscheint erst ab Klasse 4. Alle Aufgaben haben nichtnegative Ergebnisse und Divisionen gehen in der Grundeinstellung ohne Rest auf.

Wenn ihr die Klasse während der Runde wechselt, werden die verbleibenden Rechenarten für neue Aufgaben anteilig neu verteilt. Fällt die ganze Auswahl weg, gilt die Voreinstellung der neuen Klasse. Bereits bearbeitete Aufgaben bleiben im Wegbuch erhalten.

## Versionierung und Veröffentlichung

Jede Spielveröffentlichung erhält eine neue Versionsnummer. Dazu gehören die Version in `package.json` und `app.js`, ein neuer Cache-Name in `sw.js` sowie eine Datei `releases/vX.Y.Z.md` mit den Änderungen. Die Tests prüfen, dass diese Angaben zusammenpassen.

[Tests](https://github.com/PeterKopa/mathLabyrinth/actions/workflows/test.yml) laufen bei Pull Requests nach `main` und bei Änderungen auf `main`. Sie prüfen mit [Arbitre](https://github.com/jdx/arbitre) die Workflows und mit Node.js die Syntax und Spielregeln. Der Job hat nur Leserechte und benötigt keine npm-Installation.

Der [Release-Workflow](https://github.com/PeterKopa/mathLabyrinth/actions/workflows/release.yml) läuft bei Änderungen der `package.json` auf `main` oder nach manuellem Start auf `main`. Nach bestandenen Tests erstellt der Release-Job für neue Versionen den Tag, den GitHub-Release und eine Offline-ZIP. Bereits veröffentlichte Releases bleiben erhalten. Die öffentliche Spielseite wird separat aus demselben Stand veröffentlicht.

## Architektur und Tests

- `engine.js`: gewichteter Aufgabengenerator, mitwachsendes Labyrinth, Zustandsübergänge und Statistik.
- `map.js` zeichnet nur tatsächlich erkundete Wege als interaktive SVG-Karte.
- `math.js` prüft Rechnungen und erzeugt die Schritte für den Rechenjoker.
- `app.js`, `index.html`, `style.css`: kompakte Browser-Oberfläche, Assistent, Wegbuch und Bericht.
- `assets/scenes.jpg`: sechs lokal gespeicherte Abenteuerillustrationen.
- `assets/places.webp` enthält acht zusätzliche Landschaften für die vier Welten.
- `assets/worlds.webp` enthält die drei weiteren Welten, das verschlossene Tor und die Schatzkammer.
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
