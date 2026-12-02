import { useEffect, useRef, useState } from 'react';
import { buildWorldMap, drawWorldMap, mapFileName } from '../data/worldMap.js';

/**
 * Flat sheet of one world. The relief is built once for this body.
 * Hex and the download sit on this plate only.
 * @param {{ world: object, seed: string }} props
 */
export default function WorldMap({ world, seed }) {
  const canvasRef = useRef(null);
  const [hex, setHex] = useState(false);
  const [map, setMap] = useState(null);
  const worldKey = [
    seed,
    world.index ?? 0,
    world.worldType,
    world.hydrosphere,
    world.temperature,
    world.atmosphere,
    world.tidallyLocked ? 1 : 0,
  ].join('|');

  useEffect(() => {
    let cancel = false;
    setMap(null);
    const timer = window.setTimeout(() => {
      const next = buildWorldMap(world, seed);
      if (!cancel) setMap(next);
    }, 20);
    return () => {
      cancel = true;
      window.clearTimeout(timer);
    };
  }, [world, seed, worldKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !map) return undefined;
    let cancel = false;
    const paint = () => {
      if (cancel) return;
      canvas.width = map.width;
      canvas.height = map.height;
      drawWorldMap(canvas.getContext('2d'), map, { hex });
    };
    const ready = document.fonts?.ready;
    if (ready) ready.then(paint);
    else paint();
    return () => {
      cancel = true;
    };
  }, [map, hex]);

  function download() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob(blob => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = mapFileName(world);
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    }, 'image/png');
  }

  const label = map?.caption || world.worldType || 'World map';

  return (
    <>
      {map ? (
        <canvas
          ref={canvasRef}
          className="world-map-sheet"
          role="img"
          aria-label={label}
        />
      ) : (
        <p className="world-map-wait">Drawing the map</p>
      )}
      <div className="orrery-nav world-map-tools">
        <button
          type="button"
          aria-pressed={hex}
          disabled={!map}
          title={hex ? 'Hide the hex grid' : 'Show the hex grid'}
          onClick={() => setHex(current => !current)}
        >
          HEX
        </button>
        <button type="button" disabled={!map} title="Download this map" onClick={download}>
          DOWNLOAD
        </button>
      </div>
    </>
  );
}
