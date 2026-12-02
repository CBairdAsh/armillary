# Armillary — Stellar System Generator - v 1.12.0

[![License: CC BY 4.0](https://img.shields.io/badge/License-CC%20BY%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by/4.0/)

A deep, procedural star system generator for writers, game masters, and worldbuilders. Generate complete solar systems with stellar data, planetary bodies, habitable zones, sapient species, lost civilizations, and more—in seconds.

**Live tool:** [armillary-star-gen.pages.dev](https://armillary-star-gen.pages.dev/)

Copyright © 2026 [Kummer Wolfe](https://kummerwolfe.substack.com) · [CC BY 4.0](LICENSE)

---

## Why 'Armillary'

First, I made this because—while there are dozens of star generators out there—most go offline or I need to use two, three, or more to get what I want for stories, RPG campaigns, etc. Then it hit me many were all RPG system-locked. Others were so generic, I wound up using more generators to get at what I wanted.

So... Armillary was born.

As for the name? It's named after an 'armillary spehere'. For those that don't know, an 'armillary spehere' is:

>An armillary sphere (variations are known as spherical astrolabe, armilla, or armil) is a model of objects in the sky (on the celestial sphere), consisting of a spherical framework of rings, centered on Earth or the Sun, that represent lines of celestial longitude and latitude and other astronomically important features, such as the ecliptic. As such, it differs from a celestial globe, which is a smooth sphere whose principal purpose is to map the constellations. It was invented separately, in ancient China possibly as early as the 4th century BC and ancient Greece during the 3rd century BC, with later uses in the Islamic world and Medieval Europe.

As quoted from Wikipedia "armillary sphere" https://en.wikipedia.org/wiki/Armillary_sphere

---

## What It Generates

**Stellar Neighborhood**
- Density classification (Sparse / Moderate / Dense / Cluster)
- Nearby stars with distances in light years — click to explore
- Exotic objects: Nebulae (emission, reflection, dark, protostellar, planetary), Rogue Planets (navigable), Black Holes (quiescent, accreting, binary)
- Click stars and rogue planets to explore · Nebulae and black holes show info panel

**Primary System**
- Single, Binary, or Triple star configurations
- Spectral class (O B A F G K M + exotic: White Dwarf, Neutron Star, Brown Dwarf)
- Luminosity, mass, age, and habitable zone calculated per star
- Combined habitable zone for multi-star systems
- A binary or triple states how far apart the stars are, and the period of that pair. The distance is a logarithmic roll from 0.05 AU to 2,000 AU. The period is Kepler's law from that distance and the masses. A triple is a close pair, then the third star at least five times farther out. A circumbinary world orbits at 3–5 times the outer separation. A saved system keeps its sky, and shows no line, until the stars are redrawn

**Comets**
- 0–5 per system, weighted toward 0–2
- Composition (Icy, Rocky-Icy, Metallic, Carbon-rich, Exotic)
- Orbital period type (Short / Medium / Long period) with year range

**Planetary Bodies**
- Up to 12 worlds per system, orbital positions generated via Titius-Bode spacing
- 13 world types: Terrestrial, Ocean Planet, Desert, Ice Planet, Hycean, Gas Giant, Ice Giant, Gas Dwarf, Chthonian, Double Planet, Asteroid Belt, Pulsar Planet, Coreless
- Atmosphere, hydrosphere, gravity, temperature per world
- Orbital zone classification (Inner / Habitable / Outer / Fringe)
- Year length beside the AU, from the orbit and the star's mass. A circumbinary world uses the combined mass. An unbound body has none
- Day length beside the year. A tidally locked world has a day equal to its year. A resonant world has a day of twice its year. Other worlds show a day length. A belt has no day. An unbound body shows a spin, not a day
- Hazards, moon generation (Rocky, Icy, Subsurface Ocean, Cryovolcanic, Volcanic, Terrestrial, Thin Atmosphere)
- A subsurface ocean or cryovolcanic moon can hold a chemotrophic biosphere on tidal heat, in any zone. A terrestrial moon can hold a surface biosphere only in the habitable zone. Each life-bearing moon has its own block on the card. A thin atmosphere stays without a water biosphere

**Biosphere** *(habitable worlds)*
- One line on the world card: complexity, metabolism, and cover where the water already implies it
- A world with sapient species is complex. Oxygenic life nudges a carbon-based origin. Chemotrophic life nudges a sulfur-based origin
- An empty habitable world can be lifeless, microbial, or complex. Ruins roll only when that biosphere is alive
- Hycean worlds and ice do not roll oxygenic life. A subsurface ocean reads as under ice. A sunlit ocean can read as a plankton skin
- Ejection clears a biosphere that needed sunlight. A chemotrophic biosphere in a dark ocean stays, including on a subsurface or cryovolcanic moon. Crushing the world clears the line

**Sapient Species** *(habitable worlds only)*
- Biological origin (Carbon, Silicon, Sulfur, Exotic)
- Body plan, primary sense, social structure
- Technology level, disposition toward outsiders
- A space-capable people (Advanced, Stellar, or Post-Scarcity) may keep a surface port or an orbital port. Nothing is shown when they have none. A lower technology, and a transcendent people, do not roll one. A life-bearing moon uses the same rule
- 1–2 distinctive traits per species
- 0–4 species per habitable world (weighted toward 0–1)

**Lost Civilizations** *(habitable worlds with no current species)*
- 28% chance of ruins on an empty habitable world whose biosphere is still alive
- Tech level at time of collapse
- Estimated age (Recent / Ancient / Deep Past / Primordial), kept inside the star's age. A circumbinary world uses the younger star. A captured rogue keeps the age it arrived with, which can be older than this star
- Cause of collapse (War / Environmental / Plague / Cosmic Event / Transcendence / Assimilation / Unknown)

**Eject Planets**
- This ejects a planet from a system, turning it into a rogue planet. Any life there will be destroyed and civilizations will become ruins. The only exception is chemosynthetic sapient life on an ice planet with an ice planet with a subsurface ocean warmed by the core, or on a Hycean world whose ocean stays liquid on internal heat. Note, asteroid belts cannot be ejected, only destroyed.

**Crush Planets**
- This will crush a planet so that it becomes an asteroid belt. The newly made belt is the same consistency as the parent planet. Any species on the planet will be lost, their civilization destroyed.

---

## How To Use

| Action | How |
|--------|-----|
| Generate a fresh system | ⚡ Generate New |
| Lock a card | Click the left stripe or LOCK button |
| Redraw unlocked cards | ↻ Redraw Free |
| Change star count | Single / Binary / Triple selector — amber notice appears, confirm with Apply & Redraw |
| See world detail | DETAILS ▾ on any world card. On a wide screen the physical notes sit beside the life |
| Desktop sheet | From 1100px the reference stays on the left and the world cards are on the right. The system name and the star are one card. Those two columns scroll on their own, and the system type bar stays put. The center column is reserved for the orrery |
| Open a world's map | Select a solid world or moon. MAP replaces the chart with a sheet of that body. HEX, DOWNLOAD, and the frame icon sit on the sheet. SYSTEM returns to the plate you left |
| Crush a world into a belt | CRUSH on an unlocked world → confirm. Debris stays in that orbit. Atmosphere is lost. This cannot be undone |
| Eject a world | EJECT on an unlocked world → confirm. That body leaves the ladder and appears under Ejected in the neighborhood. Other orbits stay put. Species that needed sunlight die, and their civilization becomes ruins. A chemosynthetic species on an Ice Planet with a subsurface ocean, or on a Hycean world, stays alive. Hazards that needed the host star are removed. A double planet keeps tidal stress from its companion. This cannot be undone. Belts have no Eject |
| Destroy a belt | DESTROY on an unlocked asteroid belt → confirm. The belt is removed. Nothing is added to the neighborhood. This cannot be undone |
| Insert a world | + INSERT on a gap between orbits → confirm. A new body is generated at that AU and locked. Other orbits stay put |
| Update note | After boot, once per version, a notice lists the current edits and ends with the Ko-fi and author links. Continue stores that and it does not return |
| Explore a neighbor | Click a star or rogue planet in the neighborhood. That roll is saved on this system. A refresh, archive restore, or JSON export brings it back, including names and other edits made there. A seed does not. Redrawing the neighborhood drops opened neighbors that are no longer in the list |
| Name the system | Click the system name / UNNAMED SYSTEM in the overview |
| Name a world | Click ✎ name on a world card. The name stays through lock, save, export, and ejection. Redraw and crush clear it. A seed does not carry it |
| Name a species | Open Details and click Species N. Regenerating species clears that name |
| Copy seed / share link | Seed row in system overview → COPY SEED or COPY LINK |
| Optional seed on generate | Enter seed → **From seed** (Generate New always rolls fresh) |
| Import a shared system | ⬆ Import JSON (Export panel) |
| Save to archive | ↓ Save System button |
| Find saved systems | ARCHIVE tab → search box |
| Restore a saved system | ARCHIVE tab → RESTORE |
| Export | ⬇ Export JSON / ⬇ Export Text / ⎘ Copy Text |

Your current system saves automatically in your browser. Saved systems are stored in the ARCHIVE tab (up to 50 entries).

---

## Generation Methodology

Generation logic is based on **GURPS Space 4th Edition** (Steve Jackson Games) stellar and planetary generation tables, supplemented with NASA exoplanet habitability research and real stellar classification data.

Species generation draws on **GURPS Aliens** biological origin and social structure frameworks.

Key physics:
- Habitable zone: `inner = 0.95 × √L`, `outer = 1.37 × √L` (where L = solar luminosity)
- Orbital period: `P = √(a³ / M)` in Earth years (`a` in AU, `M` in solar masses). A circumbinary world uses the combined mass. A binary pair uses both stars. The world's period is calculated for display and is not part of the seed. The stellar separation is rolled, and its period is stored with it
- Day length: a locked world uses its year. A resonant world uses twice its year. Any other spin is derived from the body. It is not part of the seed
- Surface temperature: Stefan-Boltzmann–inspired scaling from orbital AU and luminosity
- Stellar mass and luminosity: coupled within spectral-class bounds
- Neutron-star primaries: ~65% chance of a pulsar planet on the innermost orbit
- Orbital spacing: Titius-Bode inspired with randomized multiplier (1.4–2.2×)
- Planetary type probability weighted by orbital zone (Inner / Habitable / Outer / Fringe)
- Spectral class distribution weighted to realistic stellar population (M-type 76.5%, K 12.1%, G 7.6%, etc.)

All methodology used for fan creative purposes with attribution.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| UI framework | React 18 + Vite 6 |
| Styling | Inline styles, Share Tech Mono font |
| PWA | vite-plugin-pwa + Workbox |
| Hosting | Cloudflare Pages (free tier) |
| Storage | Browser localStorage only — no backend, no accounts |
| Dependencies | Zero runtime dependencies beyond React |

---

## Local Development

**Prerequisites:** Node.js 22.x or later

```bash
npm install
npm run dev
```

Before deploying, run through [SMOKE_TEST.md](SMOKE_TEST.md) (quick pass ~5 min).

---

## Project Structure

```
armillary/
├── public/
│   ├── favicon.svg          Armillary sphere icon
│   ├── icon-192.png         PWA icon (generate from favicon.svg)
│   └── icon-512.png         PWA icon (generate from favicon.svg)
├── src/
│   ├── App.jsx              Full application UI and state
│   ├── main.jsx             React entry point
│   ├── tokens.js            Design constants, color palette, style helpers
│   ├── components/
│   │   └── BootSequence.jsx Nav console startup animation
│   └── data/
│       ├── stellarData.js   All generation tables (stellar, planetary, species)
│       └── generator.js     Procedural generation engine
├── vite.config.js           Vite + PWA configuration
├── index.html               HTML entry point
└── package.json
```

---

## License

**[Creative Commons Attribution 4.0 International (CC BY 4.0)](LICENSE)**

Copyright © 2026 Kummer Wolfe

Free to use, adapt, and build upon for any purpose — personal, commercial, or creative — with attribution. See [LICENSE](LICENSE) for full terms.

GURPS is a trademark of Steve Jackson Games. This tool is an independent fan creation and is not affiliated with or endorsed by Steve Jackson Games.

---

*Fiction by Kummer Wolfe — [kummerwolfe.substack.com](https://kummerwolfe.substack.com)*
