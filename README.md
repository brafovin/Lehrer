# FLEW BY

Low-poly horror flight game in the browser (Three.js). A cold, snowbound, fog-heavy world, and something follows the aircraft.

Start: open `index.html` in a browser (or run `python3 -m http.server` and visit http://localhost:8000).

- Aircraft (cheapest to most valuable): Wren C-72 (small single-engine, flares only, free starter), Sparrow Dr-2 (biplane with MG), Raider R-1 (old prop aircraft), Huey UH-1 (transport helicopter), Courier T-8 (twin-turboprop transport, optional gun pod/bombs), Fortress B-17 (bomber), Wraith PH-4 (jet), Tiger KH-9 (attack helicopter, mouse-aimed cannon), Shade SH-60 (stealth transport helicopter, door gun), Nighthawk N-117 (stealth, unarmed), Leviathan LZ-9 (rigid airship, largest vehicle, autopilot), Warden GS-13 (gunship, side guns through the camera), Blackbird SR-71 (extremely fast, every weapon), Titan G-5 (giant transport, a few huge bombs), Shroud S-2 (flying-wing stealth bomber, laser-guided bombs)
- Prices: Wren 0, Sparrow 15, Raider 30, Huey 50, Courier 80, Fortress 100, Wraith 110, Tiger 170, Shade 210, Nighthawk 250, Leviathan 280, Warden 320, SR-71 360, Titan 400, Shroud 480
- Contracts (no time limit): Passenger and Small Cargo (10), Heavy Cargo (15), Strike and Bombing Run (20); flak around strike targets
- Infinite procedural map with many airfields; land and set throttle to 0 to open the airfield menu
- Controls: mouse = look around the aircraft (V resets), wheel = throttle/brake, W/S nose up/down, A/D bank, Q/E rudder, Space cannon/MG, R missile, B bomb, F flare, C cockpit, M local map, G world map, Esc/P pause
- Helicopters: W/S climb/descend, A/D sideways, mouse turns and aims (Tiger cannon), wheel = forward thrust
- Airship: W/S climb/descend, A/D turn, wheel = thrust; release the keys and the autopilot holds course and altitude (shown in the HUD)
- Camera (C): camera overlay with REC timestamp; in the Shroud S-2 it becomes a belly targeting pod – look with the mouse, the laser marks the ground and falling bombs steer onto the dot; in the Warden GS-13 it is the port sensor for the side guns – Space 25 mm, R 40 mm, B 105 mm, aimed at the centre of the picture
- Horror: a cosmic entity (an angel with wheels of eyes) that hunts or merely passes in the distance, a smile in the fog, lights and aircraft that vanish, HUD glitches, radar phantoms, voices on the radio, cargo that should not move
- Mimic airfields: exactly one runway light is missing. Landing there means being swallowed; shooting them makes them vanish. Some ships are mimics too (flickering red light at the bow)
- Places: Deep Forest, Fog Mire, The Spires, a coast with beach and surf, an offshore oil platform, a megastructure in the storm sea far to the west (Arsenal Strip, warships), a quarry with bucket-wheel excavator, a river with a lit dam and reservoir, a disused railway with a collapsed bridge
- Map edge (±48 km): a storm that grows stronger from the outside in; calm in the eye around the megastructure
- Hangar with 3D turntable, shop (radar, artificial horizon and ground warning are optional equipment; upgrades for weapons, missiles, bombs, engine, armour, hold), inventory slots by aircraft size; the hull is repaired free of charge when docking
- Crash: a heavy, layered impact sound, then silence, howling wind and a pixel-art picture of the wreck of the exact aircraft that was flown, slowly buried by snow. The scene and the narration depend on where it happened: open wilderness, on or near a runway (fireball, nobody comes out), at sea (the wreck sinks), on a mimic runway or ship (nothing is left at all)
- Day and night: 60 minutes of night, then 10 minutes of day in near-whiteout fog (based on the clock, so it carries over reloads). The HUD shows how long until dawn or dusk.
