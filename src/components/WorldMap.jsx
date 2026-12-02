import { useEffect, useRef, useState } from 'react';
import { buildWorldMap, drawWorldMap, mapFileName } from '../data/worldMap.js';

/**
 * Four corners. Outward opens the sheet. Inward puts the column back.
 * @param {{ collapse: boolean }} props
 */
function FrameIcon({ collapse }) {
  const path = collapse
    ? 'M6 2.5V6H2.5M10 6h3.5V2.5M10 13.5V10h3.5M6 10H2.5v3.5'
    : 'M6 2.5H2.5V6M10 2.5h3.5V6M13.5 10v3.5H10M2.5 10v3.5H6';
  return (
    <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true">
      <path d={path} fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

/**
 * Flat sheet of one world. The relief is built once for this body.
 * Hex, the download, and the wide view sit on this plate only.
 * @param {{ world: object, seed: string, wide: boolean, onToggleWide: () => void }} props
 */
export default function WorldMap({ world, seed, wide = false, onToggleWide }) {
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

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    if (!wide) {
      canvas.style.width = '';
      canvas.style.height = '';
      return undefined;
    }
    const stage = canvas.parentElement;
    if (!stage) return undefined;
    const fit = () => {
      const rect = stage.getBoundingClientRect();
      const ratio = canvas.width / canvas.height;
      let width = rect.width;
      let height = width / ratio;
      if (height > rect.height) {
        height = rect.height;
        width = height * ratio;
      }
      canvas.style.width = `${Math.max(1, Math.floor(width))}px`;
      canvas.style.height = `${Math.max(1, Math.floor(height))}px`;
    };
    const observer = new ResizeObserver(fit);
    observer.observe(stage);
    fit();
    return () => {
      observer.disconnect();
      canvas.style.width = '';
      canvas.style.height = '';
    };
  }, [wide, map]);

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
        <button
          type="button"
          className="world-map-frame"
          aria-pressed={wide}
          title={wide ? 'Return the map to the column' : 'Widen the map'}
          aria-label={wide ? 'Return the map to the column' : 'Widen the map'}
          onClick={onToggleWide}
        >
          <FrameIcon collapse={wide} />
        </button>
      </div>
    </>
  );
}
