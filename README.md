# GRID 2050

[Spielen](https://kevni92.github.io/Grid2050/) · [Hochformat für Desktop-Tests](https://kevni92.github.io/Grid2050/mobile.html)

Arcade-Energiesimulation für Touchscreen und Maus. Start im Januar 1983, als in Deutschland GROWIAN und das Solarkraftwerk Pellworm in Betrieb gingen ([VDE-Chronik](https://www.vde.com/de/geschichte/chronik/kraftwerke)). Landschaft, Politik, Bauvorschriften und Preise sind Spielmodelle.

## Einstieg

1. Tippe auf **Lindenfeld anschließen → Trasse anzeigen**. Prüfe den Vorschlag und baue die Leitung. Nach dem ersten Zeitschritt gibt es die Auftragsprämie.
2. Unter **Forschung** kannst du 1983 Abwärmenutzung entwickeln oder Windmessungen und Solarzellentests starten. Die Projektkosten werden sofort abgezogen. Es läuft immer ein Projekt. Mit 5× dauern sechs Spielmonate rund 29 Sekunden.
3. Der Speicherauftrag schlägt ein geeignetes Ufer, eine Leitung und den Modus Abendspitze vor. Du kannst einen anderen Standort wählen oder in **Bauen → Speicher** selbst planen. Der Speicher lädt in diesem Modus nachts und entlädt von 17 bis 22 Uhr.
4. Über **Netz → Leitung planen** wählst du Start und Ziel. Tippe dazwischen auf freie Flächen für eigene Wegpunkte. Die Trasse umgeht Schutz- und Wohngebiete und wählt eine gemeinsame Spannung. Du kannst sie bei mehreren Möglichkeiten wechseln. Ein Umspannwerk verbindet verschiedene Spannungsebenen. Kreuzungen sind keine Knoten.
5. Die Netzkarte zeigt Spannung und Auslastung. Tippe auf eine Leitung zum Verstärken. Achte auf die Lebensdauer deiner Anlagen unter **Wandel**. Nach sechs Aufträgen kannst du frei weiterspielen.

Verschieben durch Ziehen, Zoom mit zwei Fingern oder Mausrad. Leertaste für Pause, Escape zum Schließen. Menüs und Planung pausieren das Spiel, nach Aufträgen und Forschung hält es an. Automatisches Speichern lokal pro Browser und Gerät. Alte Spielstände behalten ihre Anlagen, Guthaben und Auftragsfortschritte. Für neue und zu erneuernde Anlagen gelten die neuen Entwicklungsregeln.

## Forschung im Spiel

Jahresgrenzen sind Balancing-Entscheidungen für den regionalen Ausbau. Sie geben kein historisches Erfindungsdatum an. Zusätzlich zu diesen Grenzen müssen jeweils die Vorstufen und das eigentliche Projekt abgeschlossen sein.

| Projekt | Ab | Voraussetzung | Mio. € | Monate |
|---|---:|---|---:|---:|
| Abwärmenutzung | 1983 | – | 8 | 6 |
| Windmessprogramm | 1983 | – | 6 | 9 |
| Solarzellen im Feldtest | 1983 | – | 9 | 12 |
| Windpark | 1991 | Windmessprogramm | 18 | 18 |
| Biogasanlage | 1991 | – | 10 | 9 |
| Solarpark | 2000 | Solarzellentest | 22 | 12 |
| Batteriepark | 2005 | – | 24 | 18 |
| Quartierspeicher | 2014 | Batteriepark | 12 | 9 |
| Wasserstoff | 2025 | – | 44 | 24 |

## Simulationsregeln

- Ein simulierter Tag je Monat mit 24 Stunden. Energie und Speicher folgen diesem Tag, Einnahmen und laufende Kosten werden auf ein repräsentatives Jahr hochgerechnet.
- Ungerichtete Leitungen mit MW-Limit, Übergänge mit separater Trafoleistung, priorisierte Versorgung entlang freier Pfade. Kein AC-Lastfluss, keine Blindleistung oder Übertragungsverluste. Ausfälle werden über fehlende MW und Kosten abgebildet.
- Einspeisung nach variablen Kosten. Speicher haben Ladeverluste, maximale Leistung, Alterung und eine begrenzte Lebensdauer. Haushalte installieren Dach-PV, Speicher, E-Autos und Wärmepumpen abhängig vom Jahr und politischem Kurs.
- Pauschale Spielwerte in heutigen Euro. Das Modell trennt Stromsteuer, Konzessionsabgabe, KWK-, EEG-, Offshore- und Netzumlage sowie CO₂-Preis und jährliche Gewinnsteuer. Kein vollständiges deutsches Abgabenrecht, keine Abschreibung und kein Finanzplan für echte Anlagen.
- Der Grundstückspreis gilt für den Anlagenstandort. Ein Kauf gilt bis zum Rückbau. Wege- und Leitungsrechte sind im Trassenpreis enthalten.

## Entwicklung

Vanilla-JavaScript, ES-Module, Canvas 2D. Es gibt keine Laufzeitabhängigkeiten. Mit Node ab Version 22 führt `node --test` die Tests aus. Lokal per `python3 -m http.server 8080` starten. Ein Push auf main testet und veröffentlicht die statischen Dateien über GitHub Actions.

- world.js und terrain.js enthalten Kartenfelder, Geometrie, Baugrenzen und Relief.
- engine.js enthält Netzberechnung, Spielzeit, Projekte, Haushalte und Finanzen.
- research.js und routing.js enthalten Forschung und Trassenplanung.
- scenery.js, map.js, app.js, icons.js und style.css enthalten Darstellung und Eingabe.
