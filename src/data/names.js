// Names are a starting point the user can edit. The generator does not
// fill them. One pass writes only the blanks: a star name, worlds numbered
// outward from that star, moons numbered from the world, and species on
// a separate pattern so they do not read like the catalog.

import { getRandom } from './rng.js';

const STAR_ONSET = ['V', 'K', 'S', 'T', 'N', 'L', 'R', 'M', 'D', 'B', 'P', 'F', 'H', 'Z', 'SH', 'TH', 'CH', 'Y', 'G', 'C'];
const STAR_VOWEL = ['A', 'E', 'I', 'O', 'U', 'AE', 'EI', 'OA'];
const STAR_CODA = ['', 'N', 'R', 'S', 'L', 'TH', 'M'];

const SPECIES_ONSET = ['ZH', 'Q', 'X', 'W', 'GH', 'J', 'TL', 'SK', 'VR', 'N', 'L', 'M', 'R', 'P', 'K', 'S'];
const SPECIES_VOWEL = ['I', 'U', 'A', 'E', 'OO', 'AI', 'OU'];
const SPECIES_CODA = ['', 'N', 'SH', 'K', 'X', 'L', 'M'];
const SPECIES_TAIL = ['I', 'U', 'IX', 'AN', 'ESH', 'UUN', 'A', 'OL'];

const ROMAN = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];

function pick(list) {
  return list[Math.floor(getRandom() * list.length)];
}

function syllable(onset, vowel, coda) {
  return `${pick(onset)}${pick(vowel)}${pick(coda)}`;
}

function word(make, min, max) {
  let name = make();
  for (let i = 0; i < 8 && (name.length < min || name.length > max); i += 1) name = make();
  if (name.length > max) name = name.slice(0, max);
  return name;
}

function blank(value) {
  return !value || !String(value).trim();
}

function remember(used, value) {
  if (!blank(value)) used.add(String(value).trim());
}

/**
 * A catalog-style star name. Two or three syllables, sometimes a tail.
 * @param {Set<string>} used
 * @returns {string}
 */
export function starName(used) {
  return uniqueName(() => word(() => {
    const head = `${pick(STAR_ONSET)}${pick(STAR_VOWEL)}`;
    const tail = syllable(STAR_ONSET, STAR_VOWEL, getRandom() < 0.5 ? [''] : STAR_CODA);
    return head + tail;
  }, 4, 8), used);
}

/**
 * A species name. Different sounds from the star catalog.
 * @param {Set<string>} used
 * @returns {string}
 */
export function speciesName(used) {
  return uniqueName(() => word(() => {
    const head = syllable(SPECIES_ONSET, SPECIES_VOWEL, getRandom() < 0.4 ? [''] : SPECIES_CODA);
    return head + pick(SPECIES_TAIL);
  }, 4, 9), used);
}

function uniqueName(make, used) {
  let name = make();
  for (let i = 0; i < 8 && used.has(name); i += 1) name = make();
  if (used.has(name)) name = `${name} ${used.size + 1}`;
  used.add(name);
  return name;
}

function roman(n) {
  let out = '';
  let left = n;
  for (const [value, glyph] of ROMAN) {
    while (left >= value) {
      out += glyph;
      left -= value;
    }
  }
  return out || String(n);
}

function nameSpecies(list, used) {
  return (list || []).map(entry => {
    if (!blank(entry.name)) return entry;
    return { ...entry, name: speciesName(used) };
  });
}

/**
 * Fill empty names and leave anything already typed. The primary star
 * names the system when the system name is blank. Worlds are that name
 * plus an outward number. Belts are not numbered. Moons are the world
 * name plus a roman number. Comets take a catalog name of their own.
 * Species use their own pattern.
 * @param {object} system
 * @returns {object}
 */
export function fillEmptyNames(system) {
  if (!system) return system;
  const used = new Set();
  remember(used, system.name);
  (system.stars || []).forEach(star => remember(used, star.name));
  (system.worlds || []).forEach(world => {
    remember(used, world.name);
    (world.species || []).forEach(species => remember(used, species.name));
    (world.moons || []).forEach(moon => {
      remember(used, moon.name);
      (moon.species || []).forEach(species => remember(used, species.name));
    });
  });
  (system.comets || []).forEach(comet => remember(used, comet.name));

  const stars = (system.stars || []).map(star => (
    blank(star.name) ? { ...star, name: starName(used) } : star
  ));
  const primary = stars[0]?.name || '';
  const name = blank(system.name) && primary ? primary : (system.name || '');

  const order = new Map();
  (system.worlds || [])
    .filter(world => world.worldType !== 'Asteroid Belt' && world.orbitalAU > 0)
    .sort((a, b) => a.orbitalAU - b.orbitalAU)
    .forEach((world, index) => order.set(world.id, index + 1));

  const worlds = (system.worlds || []).map(world => {
    const place = order.get(world.id);
    const worldName = !blank(world.name) || !place || !primary
      ? (world.name || '')
      : `${primary} ${place}`;
    if (blank(world.name) && worldName) used.add(worldName);
    const moons = (world.moons || []).map((moon, index) => {
      const moonName = !blank(moon.name) || blank(worldName)
        ? (moon.name || '')
        : `${worldName} ${roman(index + 1)}`;
      if (blank(moon.name) && moonName) used.add(moonName);
      return {
        ...moon,
        name: moonName,
        species: nameSpecies(moon.species, used),
      };
    });
    return {
      ...world,
      name: worldName,
      moons,
      species: nameSpecies(world.species, used),
    };
  });

  const comets = (system.comets || []).map(comet => (
    blank(comet.name) ? { ...comet, name: starName(used) } : comet
  ));

  return { ...system, name, stars, worlds, comets };
}
