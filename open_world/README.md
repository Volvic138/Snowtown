# Ultimate Open World – Next Generation (Playable Demo)

Eine **sofort spielbare 3D-Open-World-Demo**, die direkt im Browser läuft. Kein Server, kein Build, keine Installation nötig: `index.html` doppelklicken. Three.js liegt lokal bei (`three.min.js`), funktioniert also auch offline.

> Ehrlicher Hinweis: Das ist eine eigenständige **Vertical Slice** mit den wichtigsten zusammenhängenden Systemen – kein AAA-Spiel im Umfang von GTA VI. Ziel ist Spielbarkeit und Interaktivität, nicht fotografische Grafik. Raytracing und echter Mehrspieler sind in WebGL nicht umgesetzt.

## Steuerung

| Taste | Funktion |
|---|---|
| `WASD` | Laufen / Gas, Bremse, Lenken |
| Maus | Kamera umsehen – Cursor ist ausgeblendet, Klick aktiviert zusätzlich Pointer Lock |
| `Shift` | Sprinten |
| `Space` | Springen / Handbremse / Flugzeug steigen |
| `Strg` | Flugzeug sinken |
| `E` | Interagieren, ein-/aussteigen |
| `V` | Kameraperspektive wechseln |
| `H` | Hupen |
| `F` | Taschenlampe |
| `Tab` | Smartphone |
| `M` | Große Weltkarte (Klick = Navigationsziel) |
| `Esc` | Pause / Menüs schließen |
| Gamepad | Linker Stick = Bewegung/Lenken, rechter Stick = Kamera, A = Interagieren, B = Aussteigen, X = Kamera, Schultern = Sprinten, Start = Pause |

## Enthaltene Systeme

- **Welt:** Stadt mit Wolkenkratzern, Wohngebiete, Park, Basketballplatz, Hafen, Flugplatz, Strand, Berge; Straßennetz mit Verkehr, Ampeln und Laternen.
- **Grafik v2:** Echte PBR-Materialien (Poly Haven: Gras, Asphalt, Sand, Beton je mit Diffuse/Normal/Roughness 1K), ACES-Tonemapping, Bloom, SSAO-Tiefenlicht, Farbgrading/Vignette, FXAA, PMREM-Reflexionen, dynamische Straßenlaternen und Scheinwerfer, Schatten, Kontaktschatten, Neon-Schilder, detaillierte Fassaden und Fahrzeuge.
- **Grafik v3:** Detailliertere GLB-Modelle (Auto mit Türspalten, Griffen, Bremsen, Auspuff, Sitzen und Wischern; Charakter mit Gesicht, Händen, Revers, Gürtel), 28 GLB-Türme und 30 GLB-Häuser, dynamische Belichtung zum Sonnenuntergang, Modell-Ausstellung am Startpunkt, „Neu in v3"-Übersicht im Startbildschirm.
- **Blender-Modelle:** 13 in Blender 5.3 modellierte GLB-Assets: Sportwagen, LKW, Bus, Motorrad, Boot, Flugzeug, Charakter-Rig (benannte Gelenke `ArmL/R`, `LegL/R` für Laufanimation, umrecolorbare Materialien), Laubbaum, Straßenlaterne, Wohnhaus, Büroturm, Parkbank und Ampel. Die Modelle sind als Base64 eingebettet (`models/models_data.js`), damit sie auch per Doppelklick auf `index.html` unter `file://` laden. Quellskripte: `blender_build_models.py` und `blender_build_models2.py`.
- **Stadt-Details:** Zebrastreifen an allen Kreuzungen, Pfützen und nasse Straßen bei Regen, Strandschirme, Hafencontainer, GLB-Bänke im Park, GLB-Ampeln, schwingende Bäume, volumetrische Scheinwerferkegel, filmisches Grade mit leichter chromatischer Aberration und kühlem Nacht-Look.
- **Zeit & Wetter:** Tag-Nacht-Zyklus (~8 Min), Jahreszeiten, Regen, Gewitter mit Blitzen, Nebel, Schnee, animierter Wasser-Shader mit Sonnenglitzern, Gradientenhimmel mit Sonne, Mond, Sternen und Wolken.
- **Spieler:** 4 Charaktere (Alex, Mira, Kenji, **Luna** – eigenständige Figur im modernen Open-World-Stil mit Sonnenbrille, Pferdeschwanz und Jacke), Haut/Haare/Kleidung anpassen, Springen, Sprinten, Animationen, Gesundheit, Statistiken. Die Mauskamera folgt automatisch der Bewegung, auch ohne Klick aufs Bild; der Cursor ist im Spiel ausgeblendet.
- **Fahrzeuge:** PKW, Sportwagen, SUV, LKW, Bus, Motorrad, Boot, Flugzeug; Beschleunigung, Lenken, Bremsen, Schaden, Kraftstoff, Lackierung, Reparatur, Garage, 3 Perspektiven.
- **NPCs:** ~58 Passanten mit Tagesabläufen, Berufen, Reaktionen (Flucht bei Fahndung), Gesprächen und kleinen Aufträgen.
- **Polizei:** 5 Fahndungsstufen, Verfolgungsjagd mit Blaulicht und Sirene, Festnahme mit Bußgeld, Entkommen.
- **Missionen:** Lieferung, Autorennen, Angeln, Münzsammlung, Zufallsereignisse.
- **Wirtschaft:** Bargeld, Bankkonto mit Ein-/Auszahlung, Läden, Restaurant, Fitnessstudio, Kino/Automaten (nur Spielgeld), Immobilien kaufen und möblieren.
- **Smartphone:** Kontakte, Nachrichten, Anrufe, Kamera (Foto speichern), Karte, Navigation, Kalender, Wetter, Bank, Social Media, Missionen, Optionen.
- **HUD/Menüs:** Minimap, Weltkarte, Gesundheit, Geld, Fahndungssterne, Missionsanzeige, Tacho, Pause, Einstellungen, Save/Load (localStorage, Autosave alle 60 s).

## Tipps

- Die **Missionstafel** steht direkt beim Startpunkt – mit `E` starten. Alternativ über das Handy (Tab → Missionen).
- Im **Threadz**-Laden (Nordosten) kannst du dein Aussehen ändern, in der **Precision Auto** (Osten) Fahrzeuge kaufen, lackieren und lagern.
- **Hafen:** Angeln und Boote. **Flugplatz** (Nordwesten): W beschleunigen, bei hoher Geschwindigkeit `Space` zum Abheben.
- Goldmünzen sind über die ganze Karte verteilt (auf der Minimap gelbe Punkte) und bringen Geld.
- Verkehrsunfälle und das Anfahren von Passanten erhöhen die Fahndungsstufe.

## Dateien

- `index.html` – das komplette Spiel
- `three.min.js` – lokale Three.js-Bibliothek (r128)
- `post/` – Postprocessing-Module (Bloom, SSAO, FXAA, Shader-Passes)
- `textures/` – PBR-Texturen von Poly Haven (CC0)
- `models/` – Blender-GLB-Modelle + eingebettete Base64-Daten
- `blender_build_models.py` · `blender_build_models2.py` – Quellskripte zum Nachbauen der Modelle
- `loaders/GLTFLoader.js` – GLB-Lader
- `vorschau_v2.jpg` · `vorschau_luna.jpg` · `vorschau_blender.jpg` · `vorschau_final.jpg` · `vorschau_v3.jpg` – Screenshots
- `../SPIEL_STARTEN.html` – direkter Starter im Hauptordner
- `README.md` – diese Datei

Das bestehende `index.html` im übergeordneten Ordner (Verdauungs-Atlas) wurde nicht verändert.
