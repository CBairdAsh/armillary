import { typeTemperatureMod } from './stellarData.js';

// A world's ground, drawn from the card it already has.
//
// Elevation is seeded noise on a sphere, so the date line is a place a
// river can cross. The sheet the user sees is the flat unwrap of that
// sphere. Sea level is chosen so the flooded area lands in the
// hydrosphere band on the card. The fine noise, and a closer octave
// used only for shading, sharpen the relief the eye sees. They do not
// move the shore, the ice, or the rivers. Ice follows the card's
// temperature, or the dayside of a tidal lock.
// A hycean world's hydrogen blanket carries heat, so the lock does not
// freeze the ocean the card calls warm.
// A terrestrial body keeps its rock when the orbit is cold. The sea
// freezes and the poles cap. The card says so. An ice sheet is a
// different card.
// Rivers are downhill flow, not painted strokes. Gas giants and belts
// never get here.

const WIDTH = 2048;
const HEIGHT = 1024;
const MAP_VERSION = 1;

const SURFACE = new Set([
  'Terrestrial',
  'Ocean Planet',
  'Desert',
  'Ice Planet',
  'Hycean',
  'Chthonian',
  'Double Planet',
  'Coreless',
  'Rogue/Captured',
  'Pulsar Planet',
  'Disintegrating',
]);

const GRAD3 = [
  [1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0],
  [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1],
  [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1],
];

/**
 * A solid body can carry a map. Giants and belts have no ground.
 * @param {{ worldType?: string }} world
 */
export function worldHasSurface(world) {
  return !!(world && SURFACE.has(world.worldType));
}

// Every moon in the catalog is a solid body. The ground is the card's
// description, not a second roll.
const MOON_GROUND = {
  Rocky: { surface: 'rock', atmosphere: 'None' },
  Icy: { surface: 'ice-sheet', atmosphere: 'None' },
  'Subsurface Ocean': { surface: 'ice-sheet', atmosphere: 'None', groundNote: 'ice shell' },
  Cryovolcanic: { surface: 'ice-sheet', atmosphere: 'Trace', groundNote: 'geysers' },
  Volcanic: { surface: 'lava', atmosphere: 'Trace', groundNote: 'lava' },
  Terrestrial: { surface: 'terrestrial', hydrosphere: 'possible surface water', atmosphere: 'Thin' },
  'Thin Atmosphere': { surface: 'ice-sheet', atmosphere: 'Trace', groundNote: 'frozen ground' },
};

/**
 * A moon with a listed type has ground. Gas envelopes are worlds, not moons.
 * @param {{ type?: string }} moon
 */
export function moonHasSurface(moon) {
  return !!(moon && MOON_GROUND[moon.type]);
}

/**
 * Orbit temperature at the parent, with the parent's type shift removed.
 * A giant's cold envelope does not get applied twice. The orbit itself
 * still freezes or boils a terrestrial moon's water.
 * @param {object} parent
 */
export function moonOrbitTemperature(parent) {
  const parentTemp = Number.isFinite(parent?.temperature) ? parent.temperature : 0;
  return Math.round(parentTemp - typeTemperatureMod(parent?.worldType));
}

/**
 * The sentence on the moon's card. A terrestrial moon's water follows
 * the orbit, and the sheet is drawn from that same sentence.
 * @param {object} moon
 * @param {object} parent
 */
export function moonDetailLine(moon, parent) {
  return moonGround(moon, parent).line;
}

/**
 * Liquid water can stand at the equator down to this orbit temperature.
 * Hotter than the upper bound, the thin air cannot hold it.
 */
const TERRESTRIAL_WATER_COLD = -23;
const TERRESTRIAL_WATER_HOT = 80;

function terrestrialWater(orbit) {
  if (orbit > TERRESTRIAL_WATER_HOT) {
    return {
      line: 'Substantial rocky body with thin atmosphere, surface too hot for liquid water',
      hydrosphere: 'None',
      groundNote: 'too hot for liquid water',
    };
  }
  if (orbit < TERRESTRIAL_WATER_COLD) {
    return {
      line: 'Substantial rocky body with thin atmosphere, surface water frozen',
      hydrosphere: 'possible surface water',
      groundNote: 'surface water frozen',
    };
  }
  return {
    line: 'Substantial rocky body with thin atmosphere, possible surface water',
    hydrosphere: 'possible surface water',
    groundNote: '',
  };
}

function moonGround(moon, parent) {
  const catalog = MOON_GROUND[moon?.type] || MOON_GROUND.Rocky;
  const orbit = moonOrbitTemperature(parent);
  if (moon?.type === 'Terrestrial') {
    return { ...catalog, ...terrestrialWater(orbit), orbit };
  }
  return {
    ...catalog,
    line: moon?.description || '',
    orbit,
  };
}

/**
 * The moon's card, in the shape the sheet already draws. A volcanic
 * moon is lava anyway: the card says tidal heat, not the orbit.
 * @param {object} moon
 * @param {object} parent
 */
export function moonMapBody(moon, parent) {
  const ground = moonGround(moon, parent);
  return {
    mapSlot: `${parent?.index ?? 0}:m${moon?.index ?? 0}`,
    index: moon?.index ?? 0,
    name: moon?.name || `M${(moon?.index ?? 0) + 1}`,
    worldType: moon?.type || 'Rocky',
    surface: ground.surface,
    hydrosphere: ground.hydrosphere || '',
    groundNote: ground.groundNote || '',
    atmosphere: ground.atmosphere,
    temperature: ground.surface === 'lava' ? Math.max(ground.orbit, 400) : ground.orbit,
    tidallyLocked: false,
    zone: parent?.zone,
    description: ground.line,
    biosphere: moon?.biosphere || null,
  };
}

const cache = new Map();

/**
 * @param {object} world
 * @param {string} seed
 */
export function buildWorldMap(world, seed) {
  const key = mapKey(world, seed);
  const cached = cache.get(key);
  if (cached) return cached;
  const map = renderWorldMap(world, seed);
  cache.set(key, map);
  if (cache.size > 3) cache.delete(cache.keys().next().value);
  return map;
}

function mapKey(world, seed) {
  return [
    MAP_VERSION,
    seed || '',
    world.mapSlot ?? world.index ?? 0,
    world.worldType || '',
    world.hydrosphere || '',
    world.temperature ?? '',
    world.atmosphere || '',
    world.tidallyLocked ? 1 : 0,
  ].join('|');
}

function renderWorldMap(world, seed) {
  const kind = surfaceKind(world);
  const target = seaTarget(kind, world.hydrosphere);
  const locked = !!world.tidallyLocked;
  const blanketed = world.worldType === 'Hycean';
  const cardTemp = Number.isFinite(world.temperature) ? world.temperature : 0;
  const noise = makeNoise(mapSeed(world, seed));
  const count = WIDTH * HEIGHT;
  const heights = new Float32Array(count);
  const form = new Float32Array(count);
  const relief = new Float32Array(count);
  const weights = new Float32Array(count);
  let weightSum = 0;

  for (let y = 0; y < HEIGHT; y += 1) {
    const v = y / (HEIGHT - 1);
    const lat = (v - 0.5) * Math.PI;
    const weight = Math.max(0.02, Math.cos(lat));
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);
    for (let x = 0; x < WIDTH; x += 1) {
      const u = x / WIDTH;
      const lon = u * Math.PI * 2;
      const sx = cosLat * Math.cos(lon);
      const sy = sinLat;
      const sz = cosLat * Math.sin(lon);
      const broad = fbm(noise, sx * 1.15, sy * 1.15, sz * 1.15, 3);
      const fine = fbm(noise, sx * 2.6 + 4, sy * 2.6, sz * 2.6, 2);
      const grain = fbm(noise, sx * 18 + 19, sy * 18, sz * 18, 2);
      const index = y * WIDTH + x;
      const shape = broad * 0.86 + fine * 0.14;
      heights[index] = shape;
      form[index] = shape + fine * 0.3;
      relief[index] = form[index] + grain * 0.06;
      weights[index] = weight;
      weightSum += weight;
    }
  }

  const sea = target <= 0
    ? minHeight(heights) - 1
    : target >= 1
      ? maxHeight(heights) + 1
      : levelForSea(heights, weights, weightSum, target);
  const rivers = allowsRivers(world, kind)
    ? riverMask(heights, sea, kind, world.hydrosphere, cardTemp, locked, blanketed)
    : null;
  const rgba = new Uint8ClampedArray(count * 4);
  let seaArea = 0;
  let iceArea = 0;
  let riverCells = 0;

  for (let y = 0; y < HEIGHT; y += 1) {
    const v = y / (HEIGHT - 1);
    for (let x = 0; x < WIDTH; x += 1) {
      const index = y * WIDTH + x;
      const height = heights[index];
      const wet = height < sea;
      const temp = temperatureAt(x / WIDTH, v, cardTemp, locked, blanketed);
      const iced = isIce(kind, height, sea, temp, v);
      const channel = !wet && !iced && rivers && rivers[index] === 1;
      const field = wet ? form : relief;
      const ground = field[index];
      const shade = shadeAt(field, x, y);
      const verdant = kind === 'terrestrial' && cardTemp > -8 && cardTemp < 55;
      const rgb = channel
        ? [46, 104, 150]
        : colorAt(kind, ground, sea, iced, wet, verdant);
      const lift = channel ? 1 : shade;
      const pixel = index * 4;
      rgba[pixel] = clampByte(rgb[0] * lift);
      rgba[pixel + 1] = clampByte(rgb[1] * lift);
      rgba[pixel + 2] = clampByte(rgb[2] * lift);
      rgba[pixel + 3] = 255;
      if (wet) seaArea += weights[index];
      else if (iced) iceArea += weights[index];
      if (channel) riverCells += 1;
    }
  }

  sharpen(rgba, WIDTH, HEIGHT);

  return {
    width: WIDTH,
    height: HEIGHT,
    rgba,
    seaFraction: seaArea / weightSum,
    iceFraction: iceArea / weightSum,
    riverCells,
    caption: mapCaption(world),
  };
}

/**
 * Draw the sheet. The hex grid and the caption sit on top of the relief.
 * @param {CanvasRenderingContext2D} ctx
 * @param {ReturnType<typeof buildWorldMap>} map
 * @param {{ hex?: boolean }} [options]
 */
export function drawWorldMap(ctx, map, options = {}) {
  const image = new ImageData(map.rgba, map.width, map.height);
  ctx.putImageData(image, 0, 0);
  if (options.hex) strokeHexGrid(ctx, map.width, map.height);
  drawCaption(ctx, map);
}

/**
 * @param {object} world
 */
export function mapFileName(world) {
  const raw = world?.name || world?.worldType || 'world';
  const slug = String(raw).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'world';
  return `${slug}-map.png`;
}

function mapCaption(world) {
  const hydro = String(world.hydrosphere || '').trim();
  const note = world.groundNote || (hydro && !/^(none|n\/a)$/i.test(hydro) ? hydro : '');
  return [world.name, world.worldType, note].filter(Boolean).join('  ·  ');
}

function mapSeed(world, seed) {
  return hashString(mapKey(world, seed));
}

function surfaceKind(world) {
  if (world.surface) return world.surface;
  const hydro = String(world.hydrosphere || '');
  const type = world.worldType;
  if (/lava/i.test(hydro) || type === 'Chthonian') return 'lava';
  if (/subsurface/i.test(hydro)) return 'subsurface';
  if (/ice sheet/i.test(hydro)) return 'ice-sheet';
  if (/ice cap/i.test(hydro)) return 'ice-cap';
  if (type === 'Desert') return 'desert';
  if (type === 'Ocean Planet' || type === 'Hycean' || /global ocean/i.test(hydro)) return 'ocean';
  if (/^(none|n\/a)$/i.test(hydro.trim())) return 'rock';
  return 'terrestrial';
}

function seaTarget(kind, hydro) {
  const label = String(hydro || '');
  if (kind === 'lava' || kind === 'rock' || kind === 'subsurface') return 0;
  if (kind === 'ice-sheet') return 0;
  if (/^(none|n\/a)$/i.test(label.trim())) return 0;
  if (kind === 'ocean') return 1;
  if (/arid/i.test(label)) return 0.03;
  if (/dry \(5-20/i.test(label)) return 0.12;
  if (/dry/i.test(label)) return 0.18;
  if (/moderate/i.test(label)) return 0.5;
  if (/wet/i.test(label)) return 0.8;
  if (/oceanic/i.test(label)) return 0.94;
  if (/possible surface water/i.test(label)) return 0.12;
  if (kind === 'ice-cap') return 0.15;
  if (kind === 'desert') return 0.08;
  return 0.4;
}

function allowsRivers(world, kind) {
  if (kind === 'lava' || kind === 'subsurface' || kind === 'ice-sheet' || kind === 'rock') return false;
  const air = String(world.atmosphere || '');
  if (/^(none|trace|n\/a)$/i.test(air.trim())) return false;
  return true;
}

function temperatureAt(u, v, cardTemp, locked, blanketed) {
  if (locked) {
    const lon = (u - 0.5) * Math.PI * 2;
    const lat = (v - 0.5) * Math.PI;
    const facing = Math.cos(lat) * Math.cos(lon);
    if (blanketed) return cardTemp + 12 * facing;
    const day = Math.max(0, facing);
    return cardTemp + 90 * (day - 0.3) - 50 * (1 - day);
  }
  const band = Math.cos((v - 0.5) * Math.PI);
  return cardTemp + 48 * (band - 0.637);
}

function isIce(kind, height, sea, temp, v) {
  if (kind === 'lava' || kind === 'rock') return false;
  if (kind === 'subsurface' || kind === 'ice-sheet') return height >= sea;
  if (height < sea) return temp < -6;
  if (kind === 'desert') {
    const lat = Math.abs(v - 0.5) * 2;
    return lat > 0.75 && temp < -20;
  }
  const lat = Math.abs(v - 0.5) * 2;
  if (kind === 'ice-cap' && lat > 0.62) return true;
  if (kind === 'terrestrial') {
    if (lat > 0.72 && temp < 0) return true;
    const rise = (height - sea) / Math.max(0.2, 1 - sea);
    return rise > 0.72 && temp < 8;
  }
  if (temp <= 0) return true;
  const rise = (height - sea) / Math.max(0.2, 1 - sea);
  return rise > 0.72 && temp < 8;
}

function colorAt(kind, height, sea, iced, wet, verdant) {
  if (iced && wet) {
    const depth = clamp01((sea - height) / 0.45);
    return [138 + (1 - depth) * 28, 176 + (1 - depth) * 20, 206 + (1 - depth) * 16];
  }
  if (iced) {
    const rise = clamp01((height - sea) / 0.5);
    return [200 + rise * 30, 214 + rise * 22, 224 + rise * 16];
  }
  if (wet) {
    const depth = clamp01((sea - height) / 0.45);
    return [
      18 + (1 - depth) * 36,
      58 + (1 - depth) * 48,
      96 + (1 - depth) * 36,
    ];
  }
  if (kind === 'lava') {
    const rise = clamp01((height - sea) / 0.6);
    return [
      70 + (1 - rise) * 150,
      24 + (1 - rise) * 30,
      18,
    ];
  }
  const rise = clamp01((height - sea) / 0.55);
  if (!verdant) {
    return [
      168 - rise * 20,
      132 - rise * 10,
      78 + rise * 28,
    ];
  }
  if (rise < 0.45) {
    const t = rise / 0.45;
    return [78 + t * 50, 112 - t * 10, 62 + t * 8];
  }
  const t = (rise - 0.45) / 0.55;
  return [128 + t * 70, 102 + t * 80, 70 + t * 110];
}

function sharpen(rgba, width, height) {
  const src = new Uint8ClampedArray(rgba);
  const amount = 0.55;
  for (let y = 0; y < height; y += 1) {
    const up = (y > 0 ? y - 1 : y) * width;
    const down = (y < height - 1 ? y + 1 : y) * width;
    const row = y * width;
    for (let x = 0; x < width; x += 1) {
      const left = row + ((x + width - 1) % width);
      const right = row + ((x + 1) % width);
      const index = (row + x) * 4;
      for (let channel = 0; channel < 3; channel += 1) {
        const center = src[index + channel];
        const blur = (
          src[(up + x) * 4 + channel]
          + src[(down + x) * 4 + channel]
          + src[left * 4 + channel]
          + src[right * 4 + channel]
        ) / 4;
        rgba[index + channel] = clampByte(center + amount * (center - blur));
      }
    }
  }
}

function shadeAt(heights, x, y) {
  const row = y * WIDTH;
  const left = heights[row + ((x + WIDTH - 1) % WIDTH)];
  const right = heights[row + ((x + 1) % WIDTH)];
  const up = heights[(y > 0 ? y - 1 : y) * WIDTH + x];
  const down = heights[(y < HEIGHT - 1 ? y + 1 : y) * WIDTH + x];
  const gain = 26 * (WIDTH / 1024);
  const dx = (right - left) * gain;
  const dy = (down - up) * gain;
  const nx = -dx;
  const ny = -dy;
  const nz = 1;
  const len = Math.hypot(nx, ny, nz) || 1;
  const light = nx * -0.45 + ny * -0.55 + nz * 0.7;
  const lamp = light / (len * Math.hypot(-0.45, -0.55, 0.7));
  return Math.min(1.22, Math.max(0.3, 0.4 + lamp * 0.82));
}

function riverMask(heights, sea, kind, hydro, cardTemp, locked, blanketed) {
  const count = heights.length;
  const down = new Int32Array(count);
  down.fill(-1);
  for (let y = 0; y < HEIGHT; y += 1) {
    for (let x = 0; x < WIDTH; x += 1) {
      const index = y * WIDTH + x;
      if (heights[index] < sea) continue;
      let best = heights[index];
      let sink = -1;
      for (let dy = -1; dy <= 1; dy += 1) {
        const ny = y + dy;
        if (ny < 0 || ny >= HEIGHT) continue;
        for (let dx = -1; dx <= 1; dx += 1) {
          if (dx === 0 && dy === 0) continue;
          const nx = (x + dx + WIDTH) % WIDTH;
          const neighbor = ny * WIDTH + nx;
          if (heights[neighbor] < best) {
            best = heights[neighbor];
            sink = neighbor;
          }
        }
      }
      down[index] = sink;
    }
  }

  const order = new Uint32Array(count);
  for (let i = 0; i < count; i += 1) order[i] = i;
  order.sort((a, b) => heights[b] - heights[a]);
  const flow = new Float32Array(count);
  flow.fill(1);
  for (let step = 0; step < count; step += 1) {
    const index = order[step];
    const sink = down[index];
    if (sink >= 0) flow[sink] += flow[index];
  }

  const dry = kind === 'desert' || /arid|possible surface water/i.test(String(hydro || ''));
  const scarce = /dry/i.test(String(hydro || ''));
  const gain = dry ? 3.2 : scarce ? 1.8 : 1;
  const limit = WIDTH * 0.1 * gain;
  const mask = new Uint8Array(count);
  for (let y = 0; y < HEIGHT; y += 1) {
    const v = y / (HEIGHT - 1);
    for (let x = 0; x < WIDTH; x += 1) {
      const index = y * WIDTH + x;
      if (heights[index] < sea || flow[index] < limit) continue;
      const temp = temperatureAt(x / WIDTH, v, cardTemp, locked, blanketed);
      if (temp > 0 && temp < 80) mask[index] = 1;
    }
  }
  return mask;
}

function levelForSea(heights, weights, weightSum, target) {
  let low = Infinity;
  let high = -Infinity;
  for (let i = 0; i < heights.length; i += 1) {
    if (heights[i] < low) low = heights[i];
    if (heights[i] > high) high = heights[i];
  }
  let sea = low;
  for (let step = 0; step < 18; step += 1) {
    const mid = (low + high) / 2;
    let under = 0;
    for (let i = 0; i < heights.length; i += 1) {
      if (heights[i] < mid) under += weights[i];
    }
    if (under / weightSum < target) {
      sea = mid;
      low = mid;
    } else {
      high = mid;
    }
  }
  return sea;
}

function minHeight(heights) {
  let low = Infinity;
  for (let i = 0; i < heights.length; i += 1) {
    if (heights[i] < low) low = heights[i];
  }
  return low;
}

function maxHeight(heights) {
  let high = -Infinity;
  for (let i = 0; i < heights.length; i += 1) {
    if (heights[i] > high) high = heights[i];
  }
  return high;
}

function strokeHexGrid(ctx, width, height) {
  const radius = width / 46;
  const dx = radius * 1.5;
  const dy = Math.sqrt(3) * radius;
  const cols = Math.ceil(width / dx) + 2;
  const rows = Math.ceil(height / dy) + 2;
  ctx.save();
  ctx.beginPath();
  ctx.strokeStyle = 'rgba(212, 228, 240, 0.34)';
  ctx.lineWidth = Math.max(1, width / 1024);
  for (let col = -1; col < cols; col += 1) {
    for (let row = -1; row < rows; row += 1) {
      const cx = col * dx;
      const cy = row * dy + ((col & 1) ? dy / 2 : 0);
      for (let edge = 0; edge < 6; edge += 1) {
        const angle = (Math.PI / 3) * edge;
        const x = cx + radius * Math.cos(angle);
        const y = cy + radius * Math.sin(angle);
        if (edge === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
    }
  }
  ctx.stroke();
  ctx.restore();
}

function drawCaption(ctx, map) {
  const text = map.caption;
  if (!text) return;
  const scale = map.height / 512;
  ctx.save();
  ctx.font = `${Math.round(16 * scale)}px "Share Tech Mono", monospace`;
  const width = ctx.measureText(text).width;
  const x = Math.round(16 * scale);
  const y = map.height - Math.round(28 * scale);
  ctx.fillStyle = 'rgba(8, 12, 16, 0.62)';
  ctx.fillRect(x - Math.round(8 * scale), y - Math.round(16 * scale), width + Math.round(16 * scale), Math.round(26 * scale));
  ctx.fillStyle = '#d4e4f0';
  ctx.fillText(text, x, y + 2);
  ctx.restore();
}

function fbm(noise, x, y, z, octaves) {
  let sum = 0;
  let amp = 1;
  let freq = 1;
  let norm = 0;
  for (let octave = 0; octave < octaves; octave += 1) {
    sum += amp * noise(x * freq, y * freq, z * freq);
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

function makeNoise(seed) {
  const rng = mulberry32(seed || 1);
  const source = new Uint8Array(256);
  for (let i = 0; i < 256; i += 1) source[i] = i;
  for (let i = 255; i > 0; i -= 1) {
    const swap = Math.floor(rng() * (i + 1));
    const held = source[i];
    source[i] = source[swap];
    source[swap] = held;
  }
  const perm = new Uint8Array(512);
  const permMod12 = new Uint8Array(512);
  for (let i = 0; i < 512; i += 1) {
    perm[i] = source[i & 255];
    permMod12[i] = perm[i] % 12;
  }
  return (x, y, z) => simplex3(perm, permMod12, x, y, z);
}

function simplex3(perm, permMod12, xin, yin, zin) {
  const f3 = 1 / 3;
  const g3 = 1 / 6;
  const skew = (xin + yin + zin) * f3;
  const i = Math.floor(xin + skew);
  const j = Math.floor(yin + skew);
  const k = Math.floor(zin + skew);
  const t = (i + j + k) * g3;
  const x0 = xin - (i - t);
  const y0 = yin - (j - t);
  const z0 = zin - (k - t);
  let i1;
  let j1;
  let k1;
  let i2;
  let j2;
  let k2;
  if (x0 >= y0) {
    if (y0 >= z0) {
      i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0;
    } else if (x0 >= z0) {
      i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1;
    } else {
      i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1;
    }
  } else if (y0 < z0) {
    i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1;
  } else if (x0 < z0) {
    i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1;
  } else {
    i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0;
  }
  const x1 = x0 - i1 + g3;
  const y1 = y0 - j1 + g3;
  const z1 = z0 - k1 + g3;
  const x2 = x0 - i2 + 2 * g3;
  const y2 = y0 - j2 + 2 * g3;
  const z2 = z0 - k2 + 2 * g3;
  const x3 = x0 - 1 + 3 * g3;
  const y3 = y0 - 1 + 3 * g3;
  const z3 = z0 - 1 + 3 * g3;
  const ii = i & 255;
  const jj = j & 255;
  const kk = k & 255;
  return 32 * (
    contribute(x0, y0, z0, permMod12[ii + perm[jj + perm[kk]]])
    + contribute(x1, y1, z1, permMod12[ii + i1 + perm[jj + j1 + perm[kk + k1]]])
    + contribute(x2, y2, z2, permMod12[ii + i2 + perm[jj + j2 + perm[kk + k2]]])
    + contribute(x3, y3, z3, permMod12[ii + 1 + perm[jj + 1 + perm[kk + 1]]])
  );
}

function contribute(x, y, z, gi) {
  let t = 0.6 - x * x - y * y - z * z;
  if (t < 0) return 0;
  t *= t;
  const g = GRAD3[gi];
  return t * t * (g[0] * x + g[1] * y + g[2] * z);
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(text) {
  let hash = 2166136261;
  const value = String(text);
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function clamp01(value) {
  return Math.min(1, Math.max(0, value));
}

function clampByte(value) {
  return Math.min(255, Math.max(0, Math.round(value)));
}
