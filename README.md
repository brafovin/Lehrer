# FLEW BY

Low-Poly-Horror-Flugspiel im Browser (Three.js). Kalte, verschneite, neblige Welt – und etwas folgt dir.

Start: `index.html` im Browser öffnen (oder `python3 -m http.server` und http://localhost:8000).

- Flugzeuge: Raider R-1 (Prop, gratis), Sperling Dr-2 (Doppeldecker mit MG, 25), Gespenst PH-4 (Jet, 10), Nachtfalke N-117 (Tarnkappe, unbewaffnet, 40), Festung B-17 (Bomber, 100), Schwarzvogel SR-71 (extrem schnell, alle Waffen, 150), Hubschrauber Huey UH-1 (30) und Tiger KH-9 (90, Maus-Kanone)
- Horror: kosmische Entität als Verfolger, Lächeln im Nebel, Lichter/Flugzeuge die verschwinden, HUD-Störungen
- Aufträge (je 10 Coins, kein Zeitlimit, ca. 4 Min): Passagier, Kleine Fracht, Große Fracht, Abschuss (Jet), Bombardement (Bomber)
- Unendliche, prozedurale Karte mit vielen Flughäfen; Landen + Gas auf 0 öffnet das Flughafen-Menü
- Steuerung: Maus = um das Flugzeug umsehen (V zurücksetzen), Mausrad = Gas/Bremse, W/S Nase hoch/runter, A/D neigen, Q/E Seitenruder, Leertaste Kanone/MG, R Rakete, B Bombe, F Fackel, C Cockpit, M Karte, Esc/P Pause
- Karte (M) und Minimap sind topografisch (Höhenlinien, Küste, Orte); westlich liegt das Meer, an der Kartengrenze (±30 km) tobt ein Sturm, der abstürzen lässt
- Besondere Orte: Dichter Wald, Nebelmoor (sehr dichter Nebel), Zackengrat (spitze Steinnadeln)
- Mimic-Flughäfen (wieder da): erkennbar an genau einem fehlenden Pistenlicht. Landen = verschlungen; mit Waffen beschießen und zerstören lässt sie verschwinden.
- Hubschrauber: W/S steigen/sinken, A/D seitwärts, Maus dreht und zielt (Tiger-Kanone), Mausrad = Schub nach vorne
- Küste mit Sandstrand und Schaumkante, deutlich blaues Meer mit Wellen, Offshore-Ölbohrplattform (auf Karte: ÖLPLATTFORM)
- Karte ±48 km. G = Gesamtkarte, M = Umgebungskarte. Cockpit-Radar (rechts oben) mit Auftragszielen, Plattformen und gelegentlichen Phantomsignalen.
- Ölplattform (Heli-Landeplatz zum Andocken), Megastruktur im Sturmmeer weit im Westen (4 Plattformen mit Ketten, Offshore-Piste „Arsenal-Piste“ zum Landen, Schlachtschiffe und Zerstörer), Entität jetzt als Engel mit Augenrädern; sie zieht manchmal nur in der Ferne vorbei.
- Preise: Raider 0, Sperling 20, Huey 45, Gespenst 90, Tiger 130, Festung 170, Nachtfalke 230, SR-71 320; Aufträge: 10 (Passagier/klein), 15 (groß), 20 (Abschuss/Bombardement).
- Sturm: von außen langsam stärker werdend, im Auge um die Megastruktur windstill (Landung auf der Arsenal-Piste möglich).
- Meeresverkehr: Fischerboote, selten Tanker und Containerschiffe (manche sind Mimics: zu nah = gefressen; Tell: flackerndes rotes Licht am Bug). Künstlicher Horizont im HUD, mehr extrem neblige Gebiete, Radar-Phantome verschwinden sofort, wenn man sich ihnen zuwendet.
- Megastruktur: vier getrennte Plattformen, Flotte dicht daneben, Landekomplex etwas außerhalb; Regen an der Ölplattform und im Sturmmeer.
- Hangar mit 3D-Ansicht (Drehteller), Shop (Radar, Horizont und Bodenwarnung sind keine Standardausrüstung mehr; Fackeln, Reparaturkits; Umbauten: Waffen, Raketen, Bomben, Triebwerk, Panzerung, Frachtraum), Inventar mit Slots je nach Flugzeuggröße, Hülle/Reparatur, Flak bei Abschuss-Aufträgen. Leistung aller Flugzeuge generell gesenkt (Standardbewaffnung minimal).
- Hinweis: Das Teile-System/Werkstatt wurde wieder entfernt; der Shop verkauft Ausrüstung, Verbrauchsgüter und Stufen-Umbauten.
- Reparatursystem entfernt (Hülle wird beim Andocken kostenlos instand gesetzt); alle Flugzeuge haben Fackeln (F), Anzahl je nach Flugzeug.
- Neue Orte: großer Steinbruch (Schaufelradbagger, Förderband, Silos, Brecher, Muldenkipper), Fluss mit beleuchtetem Staudamm samt Stausee, stillgelegte Bahnlinie mit Lücken, entgleisten Waggons und eingestürzter Brücke; alles auf Karte (M/G).
- Absturz: schweres, mehrschichtiges Krachen (Einschlag, reißendes Blech, Trümmer, Ohrenpfeifen), danach Stille, heulender Wind mit Böen und ein pixeliges Bild des Wracks, das langsam zugeschneit wird (Rauch versiegt, Licht erlischt, Schneedecke wächst).
