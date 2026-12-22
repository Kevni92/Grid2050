# GRID 2050

[Spielen](https://kevni92.github.io/Grid2050/) · [Hochformat für Desktop-Tests](https://kevni92.github.io/Grid2050/mobile.html)

Arcade-Energiesimulation für Touchscreen und Maus. Start im Januar 1983, als in Deutschland GROWIAN und das Solarkraftwerk Pellworm in Betrieb gingen ([VDE-Chronik](https://www.vde.com/de/geschichte/chronik/kraftwerke)). Landschaft, Politik, Bauvorschriften und Preise sind Spielmodelle.

## Einstieg

1. Tippe auf **Lindenfeld anschließen** und starte die Leitungsplanung. Tippe auf den orange markierten Ort und bestätige den Bau. Wähle 1×.
2. Erkunde das Windpotenzial über **Gelände → Wind**. Baue einen Windpark und verbinde ihn mit einem 20-kV-Anschluss. Bau und Leitungsplanung pausieren die Zeit.
3. Über **Netz → Leitung** wählst du die Spannung. Berühre freie Punkte für Kurven und einen grünen Anschluss für das Ziel. Orte nehmen 20 und 0,4 kV an. Zum Wechsel zwischen anderen Ebenen brauchst du die passenden Umspannwerke. Kreuzungen sind keine Knoten.
4. Überprüfe nachts die Versorgung und verstärke ausgelastete Abschnitte. Aktiviere bei Speichern die Abendspitze, um nachts Netzstrom zu laden. Achte auf die Lebensdauer deiner Anlagen unter **Wandel**.
5. Gewinne die sechs Aufträge bis 2050 oder spiele danach frei weiter. Bei Geldmangel pausiere und prüfe **Finanzen**.

Ziehen, zwei Finger oder Mausrad für die Karte. Leertaste für Pause, Escape zum Schließen. Autosave lokal pro Browser und Gerät. Keine Serverkonten.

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
- map.js, app.js, icons.js und style.css enthalten Darstellung und Eingabe.
