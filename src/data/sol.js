// The Sun's system as a fixed catalog. A seed cannot hold this: a seed
// replays a procedural roll, and the next generator change would move
// Earth. These bodies stay locked, so Redraw cannot scramble them.
// The neighborhood is the named stars within about twelve light years.
// Opening one still generates a system. That system is not a catalog.

import { APP_VERSION } from '../config.js';
import { SPECTRAL_CLASSES, MOON_TYPES, calculateHabitableZone } from './stellarData.js';

const SUN = SPECTRAL_CLASSES.G;

function moon(id, index, type, name, extra = {}) {
  const entry = MOON_TYPES.find(item => item.type === type);
  return {
    id,
    index,
    type,
    name,
    description: entry?.description || '',
    canSupportLife: extra.canSupportLife ?? false,
    lifeNote: extra.lifeNote || null,
    biosphere: extra.biosphere || null,
    species: [],
  };
}

function orbit(au, inclination, eccentricity) {
  return {
    inclination,
    eccentricity,
    node: 0,
    periapsis: 0,
    perihelion: Math.round(au * (1 - eccentricity) * 1000) / 1000,
    aphelion: Math.round(au * (1 + eccentricity) * 1000) / 1000,
  };
}

function world(fields) {
  return {
    atmosphere: 'N/A',
    hydrosphere: 'N/A',
    gravity: 1,
    temperature: 0,
    isHabitable: false,
    tidallyLocked: false,
    tidalResonance: false,
    biosignature: null,
    biosphere: null,
    hazards: [],
    moons: [],
    worldNotes: null,
    locked: true,
    species: [],
    isCircumbinary: false,
    ...fields,
  };
}

const UNDER_ICE = {
  complexity: 'microbial',
  metabolism: 'chemotrophic',
  cover: 'under ice',
  label: 'Microbial · chemotrophic · under ice',
};

function neighbor(id, name, spectralClass, distance, description) {
  const sc = SPECTRAL_CLASSES[spectralClass];
  return {
    id,
    objectType: 'Star',
    navigable: true,
    name,
    distance,
    spectralClass,
    color: sc.color,
    description,
  };
}

/**
 * The Sun, the eight planets, the main belt, the major moons, and the
 * named neighbors. Locked. No seed.
 * @returns {object}
 */
export function generateSolSystem() {
  const hz = calculateHabitableZone(1);
  const star = {
    id: 'sol-star',
    index: 0,
    name: 'SOL',
    spectralClass: 'G',
    luminosity: 1,
    mass: 1,
    age: 4.6,
    color: SUN.color,
    description: SUN.description,
    habitableZone: hz,
    notes: 'G2V. The Sun.',
    exotic: false,
    locked: true,
  };

  const worlds = [
    world({
      id: 'sol-mercury',
      index: 0,
      name: 'MERCURY',
      orbitalAU: 0.39,
      zone: 'INNER',
      worldType: 'Terrestrial',
      atmosphere: 'None',
      hydrosphere: 'Arid (0-5%)',
      gravity: 0.38,
      temperature: 167,
      hazards: ['Extreme temperature swings'],
      worldNotes: 'Airless rock. The dayside runs hot enough to soften lead. The nightside is frozen.',
      orbit: orbit(0.39, 7, 0.206),
    }),
    world({
      id: 'sol-venus',
      index: 1,
      name: 'VENUS',
      orbitalAU: 0.72,
      zone: 'INNER',
      worldType: 'Terrestrial',
      atmosphere: 'Dense',
      hydrosphere: 'Arid (0-5%)',
      gravity: 0.9,
      temperature: 464,
      hazards: ['Toxic atmosphere pockets'],
      worldNotes: 'A dense carbon dioxide atmosphere. The surface stays hot enough to melt lead.',
      orbit: orbit(0.72, 3.4, 0.007),
    }),
    world({
      id: 'sol-earth',
      index: 2,
      name: 'EARTH',
      orbitalAU: 1,
      zone: 'HABITABLE',
      worldType: 'Terrestrial',
      atmosphere: 'Standard',
      hydrosphere: 'Wet (70-90%)',
      gravity: 1,
      temperature: 15,
      isHabitable: true,
      biosphere: {
        complexity: 'complex',
        metabolism: 'oxygenic',
        cover: 'mixed cover',
        label: 'Complex · oxygenic · mixed cover',
      },
      moons: [moon('sol-moon', 0, 'Rocky', 'MOON')],
      worldNotes: 'Liquid water, a nitrogen-oxygen atmosphere, and a complex biosphere.',
      orbit: orbit(1, 0, 0.017),
    }),
    world({
      id: 'sol-mars',
      index: 3,
      name: 'MARS',
      orbitalAU: 1.52,
      zone: 'OUTER',
      worldType: 'Desert',
      atmosphere: 'Thin',
      hydrosphere: 'Arid (0-5%)',
      gravity: 0.38,
      temperature: -63,
      hazards: ['Dust storms'],
      moons: [
        moon('sol-phobos', 0, 'Rocky', 'PHOBOS'),
        moon('sol-deimos', 1, 'Rocky', 'DEIMOS'),
      ],
      worldNotes: 'A thin carbon dioxide atmosphere. Polar ice, and a cold desert.',
      orbit: orbit(1.52, 1.9, 0.093),
    }),
    world({
      id: 'sol-belt',
      index: 4,
      name: 'MAIN BELT',
      orbitalAU: 2.7,
      zone: 'OUTER',
      worldType: 'Asteroid Belt',
      gravity: 0,
      temperature: -100,
      hazards: ['Collision risk'],
      worldNotes: 'Rocky and metallic bodies between Mars and Jupiter.',
    }),
    world({
      id: 'sol-jupiter',
      index: 5,
      name: 'JUPITER',
      orbitalAU: 5.2,
      zone: 'FRINGE',
      worldType: 'Gas Giant',
      atmosphere: 'Hydrogen/Helium',
      gravity: 2.53,
      temperature: -110,
      hazards: ['Radiation belts', 'Lightning storms'],
      moons: [
        moon('sol-io', 0, 'Volcanic', 'IO'),
        moon('sol-europa', 1, 'Subsurface Ocean', 'EUROPA', {
          canSupportLife: true,
          lifeNote: 'Ice over a global ocean. Tidal flexing from Jupiter keeps the water liquid.',
          biosphere: UNDER_ICE,
        }),
        moon('sol-ganymede', 2, 'Icy', 'GANYMEDE'),
        moon('sol-callisto', 3, 'Icy', 'CALLISTO'),
      ],
      worldNotes: 'Hydrogen and helium. A deep radiation belt, and a storm that has lasted centuries.',
      orbit: orbit(5.2, 1.3, 0.049),
    }),
    world({
      id: 'sol-saturn',
      index: 6,
      name: 'SATURN',
      orbitalAU: 9.58,
      zone: 'FRINGE',
      worldType: 'Gas Giant',
      atmosphere: 'Hydrogen/Helium',
      gravity: 1.07,
      temperature: -140,
      hazards: ['Radiation belts'],
      moons: [
        moon('sol-enceladus', 0, 'Cryovolcanic', 'ENCELADUS', {
          canSupportLife: true,
          lifeNote: 'Water-vapor plumes off the south pole. The ocean under the ice stays liquid on tidal heat.',
          biosphere: UNDER_ICE,
        }),
        moon('sol-tethys', 1, 'Icy', 'TETHYS'),
        moon('sol-dione', 2, 'Icy', 'DIONE'),
        moon('sol-rhea', 3, 'Icy', 'RHEA'),
        moon('sol-titan', 4, 'Thin Atmosphere', 'TITAN'),
        moon('sol-iapetus', 5, 'Icy', 'IAPETUS'),
      ],
      worldNotes: 'Hydrogen and helium, with a bright ring.',
      orbit: orbit(9.58, 2.5, 0.056),
    }),
    world({
      id: 'sol-uranus',
      index: 7,
      name: 'URANUS',
      orbitalAU: 19.19,
      zone: 'FRINGE',
      worldType: 'Ice Giant',
      atmosphere: 'Methane/Ammonia',
      hydrosphere: 'Icy Mantle',
      gravity: 0.89,
      temperature: -195,
      hazards: ['Extreme cold'],
      moons: [
        moon('sol-miranda', 0, 'Icy', 'MIRANDA'),
        moon('sol-ariel', 1, 'Icy', 'ARIEL'),
        moon('sol-umbriel', 2, 'Icy', 'UMBRIEL'),
        moon('sol-titania', 3, 'Icy', 'TITANIA'),
        moon('sol-oberon', 4, 'Icy', 'OBERON'),
      ],
      worldNotes: 'An ice giant, tipped on its side.',
      orbit: orbit(19.19, 0.8, 0.047),
    }),
    world({
      id: 'sol-neptune',
      index: 8,
      name: 'NEPTUNE',
      orbitalAU: 30.07,
      zone: 'FRINGE',
      worldType: 'Ice Giant',
      atmosphere: 'Methane/Ammonia',
      hydrosphere: 'Icy Mantle',
      gravity: 1.14,
      temperature: -201,
      hazards: ['Extreme cold'],
      moons: [
        moon('sol-triton', 0, 'Cryovolcanic', 'TRITON', {
          lifeNote: 'Nitrogen geysers. The orbit is retrograde.',
        }),
      ],
      worldNotes: 'An ice giant. The wind is the fastest in the system.',
      orbit: orbit(30.07, 1.8, 0.009),
    }),
  ];

  return {
    id: 'sol-system',
    name: 'SOL',
    catalog: 'sol',
    timestamp: Date.now(),
    seed: null,
    starCount: 1,
    appVersion: APP_VERSION,
    dyson: null,
    neighborhood: {
      id: 'sol-neighborhood',
      density: 'Local',
      densityDesc: 'The Sun sits in a sparse stretch of the Local Bubble.',
      note: 'Named stars within about twelve light years. Opening one generates a system for that star.',
      locked: true,
      neighbors: [
        neighbor('sol-proxima', 'PROXIMA CENTAURI', 'M', 4.24, 'Nearest star. A flare star, bound to Alpha Centauri.'),
        neighbor('sol-alpha', 'ALPHA CENTAURI', 'G', 4.37, 'A yellow star with an orange companion.'),
        neighbor('sol-barnard', "BARNARD'S STAR", 'M', 5.96, 'A fast-moving red dwarf.'),
        neighbor('sol-wolf', 'WOLF 359', 'M', 7.86, 'A faint flare star.'),
        neighbor('sol-lalande', 'LALANDE 21185', 'M', 8.31, 'A nearby red dwarf.'),
        neighbor('sol-sirius', 'SIRIUS', 'A', 8.66, 'A white star with a white dwarf companion.'),
        neighbor('sol-epsilon', 'EPSILON ERIDANI', 'K', 10.48, 'A young orange dwarf with a debris disk.'),
        neighbor('sol-procyon', 'PROCYON', 'F', 11.46, 'A yellow-white star with a white dwarf companion.'),
        neighbor('sol-tau', 'TAU CETI', 'G', 11.91, 'A quiet sunlike star.'),
      ],
    },
    stars: [star],
    hz,
    worldCount: worlds.length,
    worlds,
    separation: null,
    comets: [
      {
        id: 'sol-halley',
        index: 0,
        name: 'HALLEY',
        composition: 'Icy',
        compDesc: 'Water ice and dust. Returns about every human lifetime.',
        periodType: 'Short-period',
        period: 76,
        periodDesc: 'Frequent inner-system passage.',
      },
      {
        id: 'sol-encke',
        index: 1,
        name: 'ENCKE',
        composition: 'Icy',
        compDesc: 'A short-period comet. The trail feeds a meteor stream.',
        periodType: 'Short-period',
        period: 3,
        periodDesc: 'Frequent inner-system passage.',
      },
      {
        id: 'sol-hale-bopp',
        index: 2,
        name: 'HALE-BOPP',
        composition: 'Icy',
        compDesc: 'A long-period comet. Bright enough to see for months.',
        periodType: 'Long-period',
        period: 2533,
        periodDesc: 'Rare apparition, originates in the outer cloud.',
      },
    ],
  };
}
