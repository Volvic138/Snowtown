# Snowtown

Snowtown ist ein interaktives Lernspiel zum Englischen: Auf einer künstlichen Stadt (Snowtown) steuert ein Weihnachtsmann eine Figur aus der Vogelperspektive – also mit Blickrichtung Norden, Osten, Süden oder Westen – zu einem Ziel, indem der Spieler englische Navigationsbefehle klickt.

Die Seite ist reines HTML + JavaScript und funktioniert ohne Build, ohne Internet und ohne Server. Einfach `Snowtown.html` im Browser öffnen.

## Inhalt

- **Stadtkarte** mit 12 Orten: Toy shop, The Browns’ house, Church, Emma’s house, Park, Grandma Rose’s house, Cinema, The Patels’ house, Ice rink, Tom's house, Bakery, Mia's house
- **Straßen:** Main Street, Snow Street, Candy Cane Road, plus Kreuzungen und eine Ampel
- **Figur:** der Weihnachtsmann (🎅) mit einer Blinkrichtung, die sich je nach Klick ändert
- **Zielauswahl** rechts im Bereich „DEIN ZIEL"

## Modi

1. **Üben** – startet bei START; Ziel wird manuell gewählt.
2. **Challenge** – startet an einem zufälligen Ort und endet an einem zufälligen anderen Ziel.
3. **Route planen** – aktiviert ein „Route planen"-Kästchen; dann werden die Befehle der Reihe nach in einer Liste geplant („Zurück" zum Korrigieren, „▶ Abspielen" zum Ausführen). Die beabsichtigten Befehle werden dabei automatisch in der Liste angezeigt.

## Englische Befehle (Auswahl)

| Englisch | Deutsch |
|---|---|
| Go straight on. | Geh geradeaus. |
| Turn left. | Bieg links ab. |
| Turn right. | Bieg rechts ab. |
| Take the first street on the left. | Nimm die erste Straße links. |
| Go along Snow Street. | Geh die Snow Street entlang. |
| Go past the church. | Geh an der Kirche vorbei. |
| Cross the street. | Überquere die Straße. |
| at the traffic lights | an der Ampel |
| at the end of the street | am Ende der Straße |
| It’s on your left. | Es ist auf deiner linken Seite. |
| It’s on your right. | Es ist auf deiner rechten Seite. |
| next to / gegenüber | neben / gegenüber |

Vollständige Satzliste mit Übersetzungen: **📖 Vokabeln** (Button in der Kopfzeile).

## Weitere Projektdateien

Im Hauptordner liegen weitere Übungsseiten und Assets:

- `index.html` – interaktive „Atlas des Verdauungstrakts"
- `SPIEL_STARTEN.html` – startet die Open-World-Seite (`open_world/index.html`)
- `open_world/` – Three.js-Projekt (3D-Welt mit Modellen, Texturen, Shadern)
- `axolotl_space/` – Blender-Builds (Axolotl-Figuren)
- Weitere `.blend`-Dateien und Sektor-Assets (Blender-Projekte)
