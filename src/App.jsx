import { useState, useCallback, useEffect, useRef } from 'react';
import { generateSystem, redrawSystem, redrawStar, redrawWorld, crushWorld, ejectWorld, destroyBelt, insertWorld, insertionSlots, ejectionLifeFate, regenerateSpeciesForWorld, regenerateMoonSpecies, generateTextSummary, generateRoguePlanetSystem, worldYearLabel, worldSpinLabel, worldRuins, formatSeparation, livingWorldsRelation, worldOrbitLabel, orbitCrossingNote, diskTiltLabel, outerBeltLabel, kuiperBeltCard, dysonLabel, habitableCount } from './data/generator.js';
import { generateSolSystem } from './data/sol.js';
import { fillEmptyNames } from './data/names.js';
import { serializeSystemExport, parseImportedJson, archiveEntryMatchesQuery } from './data/importExport.js';
import { buildSeedShareUrl } from './data/rng.js';
import { SPECTRAL_CLASSES, WORLD_TYPES, ORBITAL_ZONES } from './data/stellarData.js';
import { C, ZONE_COLORS, navBtn, cardStyle, lockStripeStyle, lockBtnStyle, panelStyle } from './tokens.js';
import BootSequence from './components/BootSequence.jsx';
import { MarkSlot, WorldMark, worldMarkKind } from './components/WorldMarks.jsx';
import Orrery from './components/Orrery.jsx';
import { apparentSuns, KUIPER_ID, sunMeasure } from './data/orrery.js';
import { moonDetailLine } from './data/worldMap.js';
import UpdateNotice, { releaseAlreadySeen, markReleaseSeen } from './components/UpdateNotice.jsx';
import { KOFI_URL, SUBSTACK_URL, LIVE_URL, LINKTREE, APP_VERSION } from './config.js';

function cssEscape(value) {
  return window.CSS?.escape ? CSS.escape(value) : value;
}

/** Bring a world card, and a moon row when one was chosen, into the column. */
function revealRecord(worldId, moonId) {
  const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  const show = () => {
    const card = document.querySelector(`[data-world-id="${cssEscape(worldId)}"]`);
    if (!card) return;
    card.scrollIntoView({ block: 'center', inline: 'nearest', behavior });
    if (!moonId) return;
    card.querySelector(`[data-moon-id="${cssEscape(moonId)}"]`)
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior });
  };
  requestAnimationFrame(() => requestAnimationFrame(show));
}

// ─── UTILITY COMPONENTS ───────────────────────────────────────────────────────
function Label({ children, color = C.PRIMARY_L }) {
  return <span className="label-lg" style={{ color }}>{children}</span>;
}
function Value({ children, color = C.TEXT, size = 15 }) {
  return <span style={{ fontSize: size, color, letterSpacing: 1 }}>{children}</span>;
}
// Label stacked above value — fixes the alignment confusion in species cards
function DataPair({ label, value, color = C.TEXT }) {
  return (
    <div className="flex-col gap-xs">
      <span className="label">{label}</span>
      <span className="value" style={{ color }}>{value}</span>
    </div>
  );
}
// Horizontal label/value for star cards
function DataRow({ label, value, color = C.TEXT }) {
  return (
    <div className="flex-between gap-md" style={{ marginBottom: 5 }}>
      <span className="label" style={{ flexShrink: 0 }}>{label}</span>
      <span className="value" style={{ color, textAlign: 'right' }}>{value}</span>
    </div>
  );
}
function Divider({ label, color = C.BORDER }) {
  return (
    <div className="flex-row gap-md" style={{ margin: '12px 0' }}>
      <div style={{ flex: 1, height: 1, background: color }}/>
      {label && <span className="label" style={{ letterSpacing: 3 }}>{label}</span>}
      <div style={{ width: 6, height: 6, background: color, transform: 'rotate(45deg)', flexShrink: 0 }}/>
      <div style={{ flex: 1, height: 1, background: color }}/>
    </div>
  );
}
function Tag({ children, color = C.PRIMARY }) {
  return (
    <span className="tag" style={{ background: color + '22', border: `1px solid ${color}55`, color }}>
      {children}
    </span>
  );
}

// A typed label. The generator never fills this in. Enter and clicking
// away save, Escape puts the previous text back, and a blank value clears it.
function EditableName({ value = '', placeholder, emptyText, onCommit, color = C.TEXT, emptyColor = C.TEXT_FAINT, fontSize = 15, letterSpacing = 2, quiet = false }) {
  const stored = typeof value === 'string' ? value : '';
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(stored);
  const skipCommit = useRef(false);

  useEffect(() => {
    if (!editing) setDraft(stored);
  }, [stored, editing]);

  const stop = (event) => event.stopPropagation();

  const commit = () => {
    if (skipCommit.current) {
      skipCommit.current = false;
      return;
    }
    setEditing(false);
    onCommit(draft.trim());
  };

  const cancel = () => {
    skipCommit.current = true;
    setDraft(stored);
    setEditing(false);
  };

  if (editing) {
    return (
      <div className="flex-row flex-wrap gap-sm" onClick={stop} onMouseDown={stop} style={{ flex: '1 1 200px' }}>
        <input
          autoFocus
          value={draft}
          onChange={e => setDraft(e.target.value.toUpperCase())}
          onBlur={commit}
          onKeyDown={e => {
            if (e.key === 'Enter') commit();
            if (e.key === 'Escape') cancel();
          }}
          maxLength={48}
          placeholder={placeholder}
          aria-label={placeholder}
          style={{
            background: C.PANEL_ALT, border: `1px solid ${C.PRIMARY}88`,
            borderRadius: 3, color: C.TEXT,
            fontSize, letterSpacing, padding: '4px 10px',
            flex: '1 1 140px', minWidth: 0, outline: 'none',
          }}
        />
        <button type="button" onMouseDown={e => e.preventDefault()} onClick={commit} style={navBtn(false, C.PRIMARY, true)}>Save</button>
        <button type="button" onMouseDown={e => e.preventDefault()} onClick={cancel} style={navBtn(false, C.TEXT_DIM, true)}>Cancel</button>
      </div>
    );
  }

  const named = stored.length > 0;
  return (
    <div
      onClick={e => { stop(e); setDraft(stored); setEditing(true); }}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { stop(e); setDraft(stored); setEditing(true); } }}
      title={named ? 'Click to rename' : 'Click to name'}
      role="button"
      tabIndex={0}
      className="flex-row"
      style={{ gap: 10, cursor: 'text', flex: quiet ? '0 0 auto' : undefined }}
    >
      <span style={{
        fontSize: !named && quiet ? 12 : fontSize,
        letterSpacing: !named && quiet ? 1 : letterSpacing,
        color: named ? color : emptyColor,
      }}>{named ? stored : emptyText}</span>
      {!(!named && quiet) && (
        <span style={{ fontSize: 10, color: C.TEXT_FAINT, letterSpacing: 1 }}>✎ rename</span>
      )}
    </div>
  );
}

function worldConfirmLabel(world) {
  return world.name ? `${world.name} (${world.worldType.toUpperCase()})` : world.worldType.toUpperCase();
}
function LockBtn({ locked, onToggle, color = C.PRIMARY }) {
  return (
    <button onClick={onToggle} style={{ ...lockBtnStyle(locked, color, false), fontSize: 10, padding: '3px 10px', flexShrink: 0 }}>
      {locked ? 'LOCKED' : 'LOCK'}
    </button>
  );
}

// ─── NEIGHBORHOOD CARD ────────────────────────────────────────────────────────
function ExoticInfoPanel({ obj, onClose }) {
  const color = obj.color || '#8866CC';
  return (
    <div style={{ background: C.PANEL_ALT, border: `1px solid ${color}55`, borderRadius: 4, padding: '14px 16px', marginTop: 8 }}>
      <div className="flex-between" style={{ marginBottom: 10 }}>
        <div className="flex-row gap-md">
          <MarkSlot kind={obj.objectType === 'Rogue Planet' ? 'drift' : null} glyph={obj.icon} size={18} />
          <span style={{ fontSize: 14, color, letterSpacing: 2 }}>{obj.label}</span>
          <Tag color={color}>{obj.objectType.toUpperCase()}</Tag>
        </div>
        <button onClick={onClose} style={navBtn(false, C.TEXT_DIM, true)}>✕ CLOSE</button>
      </div>
      <div className="body-text" style={{ marginBottom: 8 }}>{obj.description}</div>
      {obj.size && <div className="label" style={{ marginBottom: 4 }}>Est. diameter: {obj.size} light years</div>}
      {obj.mass && <div className="label" style={{ marginBottom: 4 }}>Mass: ~{obj.mass} M☉</div>}
      {obj.objectType === 'Interstellar Transient' && (<>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 16px', marginBottom: 8 }}>
          <DataPair label="Origin Direction" value={obj.origin}                       color={C.TEXT}/>
          <DataPair label="Hyperbolic Speed" value={`${obj.speed} km/s`}             color={C.TEXT}/>
          <DataPair label="Est. Departure"   value={`~${obj.departureYears} years`}  color={C.HAZARD}/>
        </div>
        <div className="note-block" style={{ borderLeftColor: `${color}44`, marginBottom: 6 }}>
          <span className="label">
            Carries chemical fingerprints from its birth stellar system. Unbound to any star — on a one-way hyperbolic trajectory through this neighborhood.
          </span>
        </div>
      </>)}
      {obj.notes && (
        <div className="note-block" style={{ borderLeftColor: `${color}44`, marginTop: 6 }}>
          <span className="hint">{obj.notes}</span>
        </div>
      )}
    </div>
  );
}

function NeighborhoodCard({ neighborhood, ejected = [], onLock, onRedraw, onNavigate, exploredSystems = {} }) {
  const [infoObj, setInfoObj] = useState(null);

  // Close the info panel whenever the neighborhood is redrawn or regenerated
  useEffect(() => { setInfoObj(null); }, [neighborhood.id]);
  const locked = neighborhood.locked;

  const handleClick = (n) => {
    if (n.navigable !== false) {
      onNavigate(n);
    } else {
      setInfoObj(prev => prev?.id === n.id ? null : n);
    }
  };

  return (
    <div style={{ ...cardStyle(locked, C.PRIMARY), marginBottom: 12 }}>
      <div onClick={() => onLock('neighborhood')} style={{ ...lockStripeStyle(locked, C.PRIMARY), minHeight: 80 }}/>
      <div className="card-body">
        <div className="flex-between" style={{ marginBottom: 10 }}>
          <Label>Stellar Neighborhood</Label>
          <div className="flex-row gap-sm">
            <LockBtn locked={locked} onToggle={() => onLock('neighborhood')} color={C.PRIMARY}/>
            {!locked && <button onClick={onRedraw} style={navBtn(false, C.PRIMARY, true)}>↻ Redraw</button>}
          </div>
        </div>
        <div className="flex-row gap-md" style={{ marginBottom: 10 }}>
          <Tag color={C.PRIMARY}>{neighborhood.density}</Tag>
          <Value color={C.TEXT_DIM} size={13}>{neighborhood.densityDesc}</Value>
        </div>
        {ejected.length > 0 && (
          <div style={{ marginBottom: 10 }}>
            <Label color={C.COLD}>Ejected</Label>
            <div className="flex-wrap gap-sm" style={{ marginTop: 6 }}>
              {[...ejected].sort((a, b) => a.neighbor.distance - b.neighbor.distance).map(entry => {
                const n = entry.neighbor;
                const explored = !!entry.rogueSystem || !!exploredSystems[n.id];
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => onNavigate(n)}
                    title={explored ? 'Return to ejected world' : 'Explore ejected world'}
                    style={{
                      background:   explored ? n.color + '18' : C.PANEL_ALT,
                      border:       `1px solid ${explored ? n.color + '88' : C.BORDER}`,
                      borderRadius: 3, padding: '6px 10px',
                      display: 'flex', gap: 6, alignItems: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <MarkSlot kind="drift" glyph={n.icon} size={14} />
                    <span style={{ fontSize: 13, color: C.TEXT_DIM }}>{n.distance} ly</span>
                    <span style={{ fontSize: 12, color: n.color }}>{entry.rogueSystem?.worlds?.[0]?.name || n.label}</span>
                    <span style={{ fontSize: 11, color: explored ? n.color + 'cc' : C.TEXT_FAINT }}>
                      {explored ? '↺ Return' : '→ Explore'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <div className="flex-wrap gap-sm">
          {neighborhood.neighbors.map(n => {
            const isStar      = !n.objectType || n.objectType === 'Star';
            const explored    = n.navigable !== false && !!exploredSystems[n.id];
            const exploredSys = exploredSystems[n.id] || null;
            const actualStar  = exploredSys?.stars?.[0];
            const displayClass = actualStar?.spectralClass || n.spectralClass;
            const displayColor = actualStar?.color || n.color;
            const redrawn     = explored && displayClass !== n.spectralClass;
            const isInfoOpen  = infoObj?.id === n.id;
            const btnColor    = displayColor;

            return (
              <button
                key={n.id}
                onClick={() => handleClick(n)}
                title={!n.navigable ? `View: ${n.label}` : explored ? 'Return to explored system' : `Explore system`}
                style={{
                  background:   explored ? btnColor + '18' : isInfoOpen ? btnColor + '22' : C.PANEL_ALT,
                  border:       `1px solid ${explored ? btnColor + '88' : isInfoOpen ? btnColor + '66' : C.BORDER}`,
                  borderRadius: 3, padding: '6px 10px',
                  display: 'flex', gap: 6, alignItems: 'center',
                  cursor: 'pointer', transition: 'border-color 0.15s, background 0.15s',
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = btnColor; e.currentTarget.style.background = btnColor + '22'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = explored ? btnColor + '88' : isInfoOpen ? btnColor + '66' : C.BORDER; e.currentTarget.style.background = explored ? btnColor + '18' : isInfoOpen ? btnColor + '22' : C.PANEL_ALT; }}
              >
                {isStar ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 2, flexShrink: 0 }}>
                    {explored && actualStar
                      ? exploredSys.stars.map((s, si) => <div key={si} style={{ width: si===0?10:7, height: si===0?10:7, borderRadius:'50%', background:s.color, boxShadow:`0 0 4px ${s.color}88` }}/>)
                      : <div style={{ width:10, height:10, borderRadius:'50%', background:displayColor, boxShadow:`0 0 4px ${displayColor}88` }}/>
                    }
                  </div>
                ) : (
                  <MarkSlot kind={n.objectType === 'Rogue Planet' ? 'drift' : null} glyph={n.icon} size={14} />
                )}
                <span style={{ fontSize: 13, color: C.TEXT_DIM }}>{n.distance} ly</span>
                {isStar ? (
                  <span style={{ fontSize: 13, color: displayColor }}>
                    {n.name && <span style={{ color: C.TEXT, marginRight: 6 }}>{n.name}</span>}
                    {displayClass}
                    {redrawn && <span style={{ fontSize: 10, color: displayColor + '88', marginLeft: 4 }}>(*{n.spectralClass})</span>}
                  </span>
                ) : (
                  <span style={{ fontSize: 12, color: n.color }}>{n.objectType}</span>
                )}
                <span style={{ fontSize: 11, color: explored ? displayColor + 'cc' : C.TEXT_FAINT }}>
                  {n.navigable === false ? (isInfoOpen ? '▴ Info' : '▾ Info') : explored ? '↺ Return' : '→ Explore'}
                </span>
              </button>
            );
          })}
        </div>

        {infoObj && <ExoticInfoPanel obj={infoObj} onClose={() => setInfoObj(null)}/>}

        <div className="flex-col gap-xs" style={{ marginTop: 8 }}>
          <span className="hint">
            Click stars to explore · Rogue planets navigable · Ejected worlds stay in this list · Opened neighbors stay with this system · Nebulae and black holes show info
          </span>
          {neighborhood.note && (
            <span className="hint">{neighborhood.note}</span>
          )}
          {Object.keys(exploredSystems).length > 0 && (
            <span style={{ fontSize: 10, color: C.TEXT_FAINT }}>
              * indicates original listed star type differs from explored system
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── STAR CARD ────────────────────────────────────────────────────────────────
function StarCard({ star, label, dyson = null, onLock, onRedraw, onRename }) {
  const locked = star.locked;
  return (
    <div className="star-card" style={{ ...cardStyle(locked, star.color), flex: 1, minWidth: 220 }}>
      <div onClick={() => onLock(star.id)} style={{ ...lockStripeStyle(locked, star.color), minHeight: 120 }}/>
      <div className="card-body">
        <div className="flex-between" style={{ marginBottom: 10 }}>
          <Label color={star.color}>{label}</Label>
          <div className="flex-row gap-sm">
            <LockBtn locked={locked} onToggle={() => onLock(star.id)} color={star.color}/>
            {!locked && <button onClick={onRedraw} style={navBtn(false, star.color, true)}>↻</button>}
          </div>
        </div>
        <div className="flex-row" style={{ gap: 12, marginBottom: 14 }}>
          <div style={{ width: 38, height: 38, borderRadius: '50%', flexShrink: 0, background: `radial-gradient(circle at 35% 35%, ${star.color}ff, ${star.color}55)`, boxShadow: `0 0 18px ${star.color}66, 0 0 6px ${star.color}44` }}/>
          <div>
            <div style={{ fontSize: 22, color: star.color, letterSpacing: 2, lineHeight: 1 }}>{star.spectralClass}</div>
            <div style={{ fontSize: 13, color: C.TEXT_DIM, marginTop: 2 }}>{star.description}</div>
            <div style={{ marginTop: 6 }}>
              <EditableName
                value={star.name || ''}
                placeholder="STAR NAME..."
                emptyText="✎ name"
                onCommit={onRename}
                color={star.color}
                emptyColor={C.TEXT_DIM}
                fontSize={star.name ? 16 : 12}
                letterSpacing={2}
                quiet={!star.name}
              />
            </div>
          </div>
        </div>
        <DataRow label="Luminosity" value={`${star.luminosity} L☉`}         color={C.STAR_G}/>
        <DataRow label="Mass"       value={`${star.mass} M☉`}                color={C.TEXT}/>
        <DataRow label="Age"        value={`${star.age} Gyr`}                 color={C.TEXT_DIM}/>
        <DataRow label="HZ Inner"   value={`${star.habitableZone.inner} AU`}  color={C.HABITABLE}/>
        <DataRow label="HZ Outer"   value={`${star.habitableZone.outer} AU`}  color={C.HABITABLE}/>
        {star.notes && (
          <div className="note-block panel-alt" style={{ marginTop: 10, borderLeftColor: `${C.PRIMARY}44` }}>
            <span className="hint" style={{ lineHeight: 1.7 }}>{star.notes}</span>
          </div>
        )}
        {star.exotic && <div style={{ marginTop: 8 }}><Tag color={C.EXOTIC}>EXOTIC TYPE</Tag></div>}
        {dyson && (
          <div style={{ marginTop: 8 }}>
            <Tag color={C.EXOTIC}>{dyson.label.toUpperCase()}</Tag>
            <div className="hint" style={{ marginTop: 6, lineHeight: 1.6 }}>
              {dyson.state === 'abandoned'
                ? `An abandoned shell at ${dyson.radiusAU} AU. The starlight stops there.`
                : `A shell at ${dyson.radiusAU} AU. The starlight stops there.`}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── WORLD CARD ───────────────────────────────────────────────────────────────
function ejectedOriginSentence(system) {
  const from = system.ejectedFrom;
  const body = system.worlds?.[0] || {};
  const who = body.name ? `${body.name} (${from.worldType})` : from.worldType;
  const zone = String(from.zone || '').replaceAll('_', ' ');
  return `Ejected ${who} from ${from.orbitalAU} AU (${zone}). No host star. The body is unbound. ${ejectedLifeBlurb(body)}`;
}

function ejectedLifeBlurb(world) {
  const species = world.species || [];
  if (species.length) return 'Chemosynthetic species are still living, and their civilization remains.';
  if (world.ruins?.cause === 'Loss of star') return 'The species died with the loss of the star. Their civilization remains as ruins.';
  return presencePhrase(world, 'are still here.');
}

function ejectionLifeSentence(world) {
  const species = world.species || [];
  if (!species.length) return presencePhrase(world, 'go with it.');
  const fate = ejectionLifeFate(world);
  if (fate.survivors.length === species.length) {
    return 'Chemosynthetic species remain, and their civilization continues.';
  }
  if (fate.survivors.length > 0) {
    return 'Sunlight-dependent species die. Chemosynthetic species remain, and their civilization continues.';
  }
  return 'Species die without the star. Their civilization becomes ruins.';
}

function presencePhrase(world, verb) {
  const parts = [];
  if (world.species?.length) parts.push('species');
  if (world.ruins) parts.push('ruins');
  if (world.moons?.length) parts.push('moons');
  if (!parts.length) return '';
  const phrase = parts.length === 1
    ? parts[0]
    : parts.length === 2
      ? `${parts[0]} and ${parts[1]}`
      : `${parts.slice(0, -1).join(', ')}, and ${parts[parts.length - 1]}`;
  return `${phrase.charAt(0).toUpperCase()}${phrase.slice(1)} ${verb}`;
}

function InsertSlot({ slot, armed, onArm, onConfirm, onCancel }) {
  const zoneColor = ZONE_COLORS[slot.zone] || C.PRIMARY;
  if (!armed) {
    return (
      <div style={{ margin: '2px 0 8px' }}>
        <button type="button" onClick={onArm} style={navBtn(false, zoneColor, true)}>+ Insert · {slot.au} AU · {slot.zone.replace('_', ' ')}</button>
      </div>
    );
  }
  return (
    <div style={{
      margin: '2px 0 8px', padding: '10px 14px',
      background: C.HAZARD + '11', border: `1px solid ${C.HAZARD}55`, borderRadius: 4,
    }}>
      <div style={{ fontSize: 12, color: C.HAZARD, lineHeight: 1.6 }}>
        ⚠ INSERT A WORLD AT {slot.au} AU ({slot.zone.replace('_', ' ')})
        {' '}— a new body is generated in this orbit and locked. Other orbits stay put.
      </div>
      <div className="flex-row flex-wrap" style={{ gap: 12, marginTop: 10, justifyContent: 'flex-end' }}>
        <button type="button" onClick={onConfirm} style={{ ...navBtn(false, C.HAZARD), fontSize: 11 }}>Insert</button>
        <button type="button" onClick={onCancel} style={{ ...navBtn(false, C.TEXT_DIM, true), fontSize: 11 }}>✕ Cancel</button>
      </div>
    </div>
  );
}

function MoonLifeBlock({ moon, parent, unbound, selected = false, onSelect, onRename, onRenameSpecies, onGenerateSpecies }) {
  const species = moon.species || [];
  return (
    <div
      className={selected ? 'moon-life-card moon-detail moon-detail--selected' : 'moon-life-card moon-detail'}
      data-moon-id={moon.id}
      onClick={event => {
        if (event.target.closest('button, input, a, textarea, select')) return;
        event.stopPropagation();
        onSelect?.();
      }}
      style={{ background: C.PANEL_ALT, border: `1px solid ${selected ? C.BORDER_HI : `${C.HABITABLE}33`}`, borderRadius: 3, padding: '12px 14px' }}
    >
      <div className="moon-life-head">
        <Label color={C.HABITABLE}>Moon {moon.index + 1} · {moon.type}</Label>
        <EditableName
          value={moon.name || ''}
          placeholder="MOON NAME..."
          emptyText="✎ name"
          onCommit={onRename}
          color={C.TEXT}
          emptyColor={C.TEXT_DIM}
          fontSize={13}
          letterSpacing={1}
          quiet={!moon.name}
        />
        {moon.canSupportLife && !unbound && (
          <button type="button" onClick={onGenerateSpecies} style={navBtn(false, C.HABITABLE, true)}>↻ Regen Species</button>
        )}
      </div>
      <div style={{ fontSize: 12, color: C.TEXT_DIM, marginBottom: 6 }}>{moonDetailLine(moon, parent)}</div>
      {moon.biosphere?.label && (
        <div style={{ marginBottom: 6, fontSize: 13, color: C.TEXT_DIM }}>
          BIOSPHERE: <span style={{ color: C.HABITABLE }}>{moon.biosphere.label}</span>
        </div>
      )}
      {moon.lifeNote && (
        <div className="note-block" style={{ marginTop: 4, marginBottom: 8, borderLeftColor: `${C.HABITABLE}66` }}>
          <span style={{ fontSize: 12, color: C.HABITABLE }}>{moon.lifeNote}</span>
        </div>
      )}
      <Label color={C.HABITABLE}>Sapient Species ({species.length})</Label>
      {species.length === 0 && (
        <div style={{ marginTop: 6 }}>
          <span style={{ fontSize: 13, color: C.TEXT_FAINT }}>No sapient life detected on this moon.</span>
        </div>
      )}
      <div style={{ marginTop: 8 }}>
        {species.map((sp, si) => (
          <SpeciesCard key={sp.id} species={sp} index={si} onRename={name => onRenameSpecies(sp.id, name)} />
        ))}
      </div>
    </div>
  );
}

function WorldCard({ world, index, worlds = [], stars = [], separation = null, selected = false, focusedMoonId = null, onSelect, onSelectMoon, onLock, onRedraw, onRename, onRenameMoon, onRenameSpecies, onGenerateSpecies, onGenerateMoonSpecies, canRestructure = false, unbound = false, pendingKind = null, onArmEdit, onConfirmCrush, onConfirmEject, onConfirmDestroy, onCancelEdit }) {
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (!focusedMoonId) return undefined;
    setExpanded(true);
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    const timer = window.setTimeout(() => {
      const card = document.querySelector(`[data-world-id="${cssEscape(world.id)}"]`);
      card?.querySelector(`[data-moon-id="${cssEscape(focusedMoonId)}"]`)
        ?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior });
    }, 40);
    return () => window.clearTimeout(timer);
  }, [focusedMoonId, world.id]);
  const locked    = world.locked;
  const zoneInk   = ZONE_COLORS[world.zone] || C.PRIMARY;
  const zoneColor = world.zone === 'HABITABLE' ? zoneInk : C.PRIMARY;
  const worldDef  = WORLD_TYPES[world.worldType];
  const yearLabel = unbound ? null : worldYearLabel(world, stars);
  const sunView = unbound ? null : apparentSuns(world, stars, separation);
  const sun = sunMeasure(sunView);
  const spin = worldSpinLabel(world, stars);
  const ruins = worldRuins(world, unbound ? null : stars);
  const orbitBits = [unbound ? 'UNBOUND' : `${world.orbitalAU} AU`];
  if (yearLabel) orbitBits.push(`year ${yearLabel}`);
  if (spin) orbitBits.push(spin);
  const hasDetails = world.hazards.length > 0 || world.moons.length > 0 || world.isHabitable
    || world.tidallyLocked || world.tidalResonance || world.biosignature
    || world.isCircumbinary || world.worldNotes;
  const barrenMoons = (world.moons || []).filter(moon => !moon.canSupportLife && !moon.biosphere);
  const livingMoons = (world.moons || []).filter(moon => moon.canSupportLife || moon.biosphere);
  const orbitLabel = unbound ? null : worldOrbitLabel(world, stars);
  const crossing = unbound ? null : orbitCrossingNote(world, worlds, stars);

  return (
    <div
      className={selected ? 'world-card world-card--selected' : 'world-card'}
      data-world-id={world.id}
      onClick={event => {
        if (event.target.closest('button, input, a, textarea, select, [data-moon-id]')) return;
        onSelect?.(world.id);
      }}
      style={{ ...cardStyle(locked, zoneInk), borderLeft: `4px solid ${zoneInk}` }}
    >
      <div onClick={() => onLock(world.id)} style={{ ...lockStripeStyle(locked, zoneInk), minHeight: 64 }}/>
      <div className="world-card-body">
        {world.name ? (
          <div style={{ marginBottom: 6 }}>
            <EditableName
              value={world.name}
              placeholder="WORLD NAME..."
              emptyText="✎ name"
              onCommit={name => onRename(world.id, name)}
              color={C.TEXT}
              fontSize={16}
              letterSpacing={3}
            />
          </div>
        ) : null}
        {/* Header */}
        <div className="world-head flex-row flex-wrap gap-md">
          <div className="world-identity">
            <span style={{ fontSize: 13, color: C.TEXT_FAINT }}>[{index + 1}]</span>
            <span style={{ fontSize: 15, color: zoneColor }}>{world.worldType}</span>
            <MarkSlot kind={worldMarkKind(world.worldType)} glyph={worldDef?.icon} size={15} />
            <Tag color={zoneColor}>{world.zone.replace('_', ' ')}</Tag>
            <span style={{ fontSize: 12, color: C.TEXT_DIM }}>{orbitBits.join(' · ')}</span>
            {world.isCircumbinary && <Tag color={C.STAR_G}>★ CIRCUMBINARY</Tag>}
            {world.worldType === 'Pulsar Planet' && world.orbitalAU > 0 && <Tag color={C.STAR_NS}>★ PULSAR ORBIT</Tag>}
            {world.debris         && <Tag color={zoneColor}>DEBRIS · {world.debris.toUpperCase()}</Tag>}
            {world.isHabitable    && <Tag color={C.HABITABLE}>★ HABITABLE</Tag>}
            {world.starlight === false && <Tag color={C.COLD}>NO STARLIGHT</Tag>}
            {world.tidallyLocked  && <Tag color={C.COLD}>⟳ TIDALLY LOCKED</Tag>}
            {world.tidalResonance && <Tag color={C.COLD}>⟳ RESONANCE</Tag>}
            {world.biosignature   && <Tag color={world.biosignature.color}>🔬 {world.biosignature.shortLabel}</Tag>}
          </div>
          <div className="world-actions">
            <LockBtn locked={locked} onToggle={() => onLock(world.id)} color={zoneColor}/>
            {!locked && !unbound && <button onClick={onRedraw} style={navBtn(false, zoneColor, true)}>↻ Redraw</button>}
            {canRestructure && !locked && world.worldType !== 'Asteroid Belt' && pendingKind !== 'crush' && (
              <button type="button" onClick={() => onArmEdit('crush')} style={navBtn(false, C.HAZARD, true)}>Crush</button>
            )}
            {canRestructure && !locked && world.worldType !== 'Asteroid Belt' && pendingKind !== 'eject' && (
              <button type="button" onClick={() => onArmEdit('eject')} style={navBtn(false, C.HAZARD, true)}>Eject</button>
            )}
            {canRestructure && !locked && world.worldType === 'Asteroid Belt' && pendingKind !== 'destroy' && (
              <button type="button" onClick={() => onArmEdit('destroy')} style={navBtn(false, C.HAZARD, true)}>Destroy</button>
            )}
            {hasDetails && (
              <button onClick={() => setExpanded(e => !e)} style={navBtn(expanded, C.PRIMARY, true)}>
                {expanded ? 'CLOSE ▲' : 'DETAILS ▾'}
              </button>
            )}
          </div>
        </div>
        {!world.name && (
          <div style={{ marginBottom: 6 }}>
            <EditableName
              value=""
              placeholder="WORLD NAME..."
              emptyText="✎ name"
              onCommit={name => onRename(world.id, name)}
              emptyColor={C.TEXT_DIM}
              quiet
            />
          </div>
        )}
        {/* Summary */}
        <div className="world-stats flex-wrap gap-lg">
          <span style={{ fontSize: 13, color: C.TEXT_DIM }}>ATM: <span style={{ color: C.TEXT }}>{world.atmosphere}</span></span>
          <span style={{ fontSize: 13, color: C.TEXT_DIM }}>H₂O: <span style={{ color: C.TEXT }}>{world.hydrosphere}</span></span>
          <span style={{ fontSize: 13, color: C.TEXT_DIM }}>G: <span style={{ color: C.TEXT }}>{world.gravity}g</span></span>
          <span style={{ fontSize: 13, color: C.TEXT_DIM }}>T: <span style={{ color: world.temperature > 50 ? C.HAZARD : world.temperature < -50 ? C.COLD : C.TEXT }}>{world.temperature}°C</span></span>
          {sun && (
            <span
              style={{ fontSize: 13, color: C.TEXT_DIM }}
              title="Angular diameter at this orbit, derived from luminosity and spectral type."
            >
              {sunView.discs.length > 1 ? 'SUNS' : 'SUN'}: <span style={{ color: C.TEXT }}>{sun}</span>
            </span>
          )}
          {world.moons.length > 0 && <span style={{ fontSize: 13, color: C.TEXT_DIM }}>MOONS: <span style={{ color: C.TEXT }}>{world.moons.length}</span></span>}
        </div>
        {orbitLabel && (
          <div
            style={{ marginTop: 6, fontSize: 13, color: C.TEXT_DIM }}
            title="Inclination to the system plane. Perihelion and aphelion when the orbit is eccentric."
          >
            ORBIT: <span style={{ color: C.TEXT }}>{orbitLabel}</span>
          </div>
        )}
        {crossing && (
          <div style={{ marginTop: 4, fontSize: 13, color: C.TEXT_DIM }}>{crossing}</div>
        )}
        {world.biosphere?.label && (
          <div style={{ marginTop: 6, fontSize: 13, color: C.TEXT_DIM }}>
            BIOSPHERE: <span style={{ color: C.HABITABLE }}>{world.biosphere.label}</span>
          </div>
        )}
        {livingMoons.some(moon => moon.biosphere?.label) && (
          <div className="world-moon-lines">
            {livingMoons.filter(moon => moon.biosphere?.label).map(moon => (
              <div
                key={moon.id}
                data-moon-id={moon.id}
                className={moon.id === focusedMoonId ? 'moon-detail moon-detail--line moon-detail--selected' : 'moon-detail moon-detail--line'}
                role="button"
                tabIndex={0}
                aria-pressed={moon.id === focusedMoonId}
                aria-label={`${moon.name || `Moon ${moon.index + 1}`}, ${moon.type}. Show it on the orrery.`}
                onClick={event => {
                  event.stopPropagation();
                  onSelectMoon?.(world.id, moon.id);
                }}
                onKeyDown={event => {
                  if (event.key !== 'Enter' && event.key !== ' ') return;
                  event.preventDefault();
                  event.stopPropagation();
                  onSelectMoon?.(world.id, moon.id);
                }}
              >
                {moon.name || `MOON ${moon.index + 1}`} · {moon.type} · <span style={{ color: C.HABITABLE }}>{moon.biosphere.label}</span>
              </div>
            ))}
          </div>
        )}
        {pendingKind === 'crush' && (
          <div style={{
            marginTop: 10, padding: '10px 14px',
            background: C.HAZARD + '11', border: `1px solid ${C.HAZARD}55`, borderRadius: 4,
          }}>
            <div style={{ fontSize: 12, color: C.HAZARD, lineHeight: 1.6 }}>
              ⚠ CRUSH [{index + 1}] {worldConfirmLabel(world)} AT {world.orbitalAU} AU
              {' '}— it becomes an asteroid belt of this world's debris, in the same orbit. This cannot be undone.
              {presencePhrase(world, 'are destroyed.') ? ` ${presencePhrase(world, 'are destroyed.')}` : ''}
            </div>
            <div className="flex-row flex-wrap" style={{ gap: 12, marginTop: 10, justifyContent: 'flex-end' }}>
              <button type="button" onClick={onConfirmCrush} style={{ ...navBtn(false, C.HAZARD), fontSize: 11 }}>Crush</button>
              <button type="button" onClick={onCancelEdit} style={{ ...navBtn(false, C.TEXT_DIM, true), fontSize: 11 }}>✕ Cancel</button>
            </div>
          </div>
        )}
        {pendingKind === 'eject' && (
          <div style={{
            marginTop: 10, padding: '10px 14px',
            background: C.HAZARD + '11', border: `1px solid ${C.HAZARD}55`, borderRadius: 4,
          }}>
            <div style={{ fontSize: 12, color: C.HAZARD, lineHeight: 1.6 }}>
              ⚠ EJECT [{index + 1}] {worldConfirmLabel(world)} AT {world.orbitalAU} AU
              {' '}— it leaves this system and becomes a rogue planet in the neighborhood. This cannot be undone.
              {ejectionLifeSentence(world) ? ` ${ejectionLifeSentence(world)}` : ''}
            </div>
            <div className="flex-row flex-wrap" style={{ gap: 12, marginTop: 10, justifyContent: 'flex-end' }}>
              <button type="button" onClick={onConfirmEject} style={{ ...navBtn(false, C.HAZARD), fontSize: 11 }}>Eject</button>
              <button type="button" onClick={onCancelEdit} style={{ ...navBtn(false, C.TEXT_DIM, true), fontSize: 11 }}>✕ Cancel</button>
            </div>
          </div>
        )}
        {pendingKind === 'destroy' && (
          <div style={{
            marginTop: 10, padding: '10px 14px',
            background: C.HAZARD + '11', border: `1px solid ${C.HAZARD}55`, borderRadius: 4,
          }}>
            <div style={{ fontSize: 12, color: C.HAZARD, lineHeight: 1.6 }}>
              ⚠ DESTROY [{index + 1}] {worldConfirmLabel(world)} AT {world.orbitalAU} AU
              {' '}— the belt is removed from this system. This cannot be undone.
            </div>
            <div className="flex-row flex-wrap" style={{ gap: 12, marginTop: 10, justifyContent: 'flex-end' }}>
              <button type="button" onClick={onConfirmDestroy} style={{ ...navBtn(false, C.HAZARD), fontSize: 11 }}>Destroy</button>
              <button type="button" onClick={onCancelEdit} style={{ ...navBtn(false, C.TEXT_DIM, true), fontSize: 11 }}>✕ Cancel</button>
            </div>
          </div>
        )}
        {/* Expanded. Notes, barren moons, then each life-bearing moon, then this world's people. */}
        {expanded && (
          <div style={{ marginTop: 12 }}>
            <Divider label="DETAIL"/>
            <div className="world-detail-grid">
              {(world.isCircumbinary || world.tidallyLocked || world.tidalResonance || world.biosignature || world.worldNotes || world.hazards.length > 0 || barrenMoons.length > 0) && (
                <div className="world-detail-physical">
                  {world.isCircumbinary && (
                    <div className="info-panel" style={{ border: `1px solid ${C.STAR_G}44`, marginBottom: 12 }}>
                      <span style={{ fontSize: 11, color: C.STAR_G }}>★ CIRCUMBINARY ORBIT — </span>
                      <span style={{ fontSize: 11, color: C.TEXT_DIM }}>This world orbits all stars in the system around their combined center of mass. Two suns cross the sky.</span>
                    </div>
                  )}
                  {(world.tidallyLocked || world.tidalResonance) && (
                    <div className="info-panel" style={{ border: `1px solid ${C.COLD}44`, marginBottom: 12 }}>
                      {world.tidallyLocked && (<>
                        <span style={{ fontSize: 11, color: C.COLD }}>⟳ TIDALLY LOCKED — </span>
                        <span style={{ fontSize: 11, color: C.TEXT_DIM }}>Permanent dayside and nightside. Terminator zone may be the most habitable region.</span>
                      </>)}
                      {world.tidalResonance && (<>
                        <span style={{ fontSize: 11, color: C.COLD }}>⟳ SPIN-ORBIT RESONANCE — </span>
                        <span style={{ fontSize: 11, color: C.TEXT_DIM }}>Slow rotation in gravitational resonance. Extreme temperature swings between long days and nights.</span>
                      </>)}
                    </div>
                  )}
                  {world.biosignature && (
                    <div className="info-panel" style={{ border: `1px solid ${world.biosignature.color}55`, marginBottom: 12 }}>
                      <div className="flex-row gap-md" style={{ marginBottom: 6 }}>
                        <span style={{ fontSize: 12, color: world.biosignature.color }}>🔬 BIOSIGNATURE CANDIDATE</span>
                        <Tag color={world.biosignature.color}>{world.biosignature.label}</Tag>
                        <Tag color={C.TEXT_DIM}>{world.biosignature.confidence}</Tag>
                      </div>
                      <span className="label" style={{ lineHeight: 1.8 }}>
                        {world.biosignature.description}
                      </span>
                    </div>
                  )}
                  {world.worldNotes && (
                    <div className="info-panel" style={{ border: `1px solid ${C.HAZARD}33`, marginBottom: 12 }}>
                      <span style={{ fontSize: 11, color: C.HAZARD }}>⚠ </span>
                      <span style={{ fontSize: 11, color: C.TEXT_DIM }}>{world.worldNotes}</span>
                    </div>
                  )}
                  {world.hazards.length > 0 && (
                    <div style={{ marginBottom: 12 }}>
                      <Label color={C.HAZARD}>Hazards</Label>
                      <div className="flex-wrap gap-sm" style={{ marginTop: 6 }}>
                        {world.hazards.map((h, i) => <Tag key={i} color={C.HAZARD}>{h}</Tag>)}
                      </div>
                    </div>
                  )}
                  {barrenMoons.length > 0 && (
                    <div style={{ marginBottom: 12 }}>
                      <Label>{livingMoons.length > 0 ? 'Barren moons' : `Moons (${world.moons.length})`}</Label>
                      <div className="flex-col gap-sm" style={{ marginTop: 6 }}>
                        {barrenMoons.map(moon => (
                          <div
                            key={moon.id}
                            data-moon-id={moon.id}
                            className={moon.id === focusedMoonId ? 'moon-detail moon-detail--row moon-detail--selected flex-row flex-wrap gap-sm' : 'moon-detail moon-detail--row flex-row flex-wrap gap-sm'}
                            role="button"
                            tabIndex={0}
                            aria-pressed={moon.id === focusedMoonId}
                            aria-label={`${moon.name || `Moon ${moon.index + 1}`}, ${moon.type}. Show it on the orrery.`}
                            onClick={event => {
                              event.stopPropagation();
                              onSelectMoon?.(world.id, moon.id);
                            }}
                            onKeyDown={event => {
                              if (event.key !== 'Enter' && event.key !== ' ') return;
                              event.preventDefault();
                              event.stopPropagation();
                              onSelectMoon?.(world.id, moon.id);
                            }}
                          >
                            <span style={{ fontSize: 12, color: C.TEXT_FAINT }}>M{moon.index + 1}</span>
                            <EditableName
                              value={moon.name || ''}
                              placeholder="MOON NAME..."
                              emptyText="✎ name"
                              onCommit={name => onRenameMoon?.(world.id, moon.id, name)}
                              color={C.TEXT}
                              emptyColor={C.TEXT_DIM}
                              fontSize={12}
                              letterSpacing={1}
                              quiet={!moon.name}
                            />
                            <Tag color={C.TEXT_DIM}>{moon.type}</Tag>
                            <span style={{ fontSize: 12, color: C.TEXT_DIM }}>{moonDetailLine(moon, world)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
              {(livingMoons.length > 0 || world.isHabitable || world.species?.length > 0 || ruins) && (
                <div className="world-detail-life">
                  {livingMoons.length > 0 && (
                    <div style={{ marginBottom: 12 }}>
                      <Label>{barrenMoons.length > 0 ? 'Life-bearing moons' : `Moons (${world.moons.length})`}</Label>
                      <div className="world-life-moons">
                        {livingMoons.map(moon => (
                          <MoonLifeBlock
                            key={moon.id}
                            moon={moon}
                            parent={world}
                            unbound={unbound}
                            selected={moon.id === focusedMoonId}
                            onSelect={() => onSelectMoon?.(world.id, moon.id)}
                            onRename={name => onRenameMoon?.(world.id, moon.id, name)}
                            onRenameSpecies={(speciesId, name) => onRenameSpecies(world.id, speciesId, name)}
                            onGenerateSpecies={() => onGenerateMoonSpecies(world.id, moon.id)}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                  {(world.isHabitable || world.species?.length > 0 || ruins) && (
                    <div style={{ marginTop: 8 }}>
                      <div className="flex-between" style={{ marginBottom: 8 }}>
                        <Label color={C.HABITABLE}>Sapient Species ({world.species?.length || 0})</Label>
                        {world.isHabitable && (
                          <button onClick={() => onGenerateSpecies(world.id)} style={navBtn(false, C.HABITABLE, true)}>↻ Regen Species</button>
                        )}
                      </div>
                      {world.isHabitable && world.species.length === 0 && (
                        <span style={{ fontSize: 13, color: C.TEXT_FAINT }}>No sapient life detected on this world.</span>
                      )}
                      {(world.species || []).map((sp, si) => (
                        <SpeciesCard key={sp.id} species={sp} index={si} onRename={name => onRenameSpecies(world.id, sp.id, name)}/>
                      ))}
                      {ruins && world.species.length === 0 && (
                        <div style={{ marginTop: 10, background: C.PANEL_ALT, border: `1px solid ${C.DANGER}44`, borderRadius: 3, padding: '12px 14px' }}>
                          <div className="flex-row flex-wrap gap-md" style={{ marginBottom: 10 }}>
                            <span style={{ fontSize: 13, color: C.DANGER, letterSpacing: 2 }}>☠ RUINS DETECTED</span>
                            <Tag color={C.DANGER}>{ruins.tech}</Tag>
                            <Tag color={C.TEXT_DIM}>{ruins.ageLabel}</Tag>
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 20px', marginBottom: 10 }}>
                            <DataPair label="Civilization Tech" value={ruins.tech}  color={C.TEXT}/>
                            <DataPair label="Estimated Age"     value={`~${ruins.ageYears.toLocaleString()} yrs`} color={C.TEXT}/>
                            <DataPair label="Collapse Cause"    value={ruins.cause} color={C.DANGER}/>
                          </div>
                          <div className="note-block" style={{ borderLeftColor: `${C.DANGER}44`, marginBottom: 6 }}>
                            <span className="body-text" style={{ lineHeight: 1.8 }}>{ruins.causeDesc}</span>
                          </div>
                          <div className="note-block" style={{ borderLeftColor: `${C.TEXT_FAINT}44` }}>
                            <span className="hint" style={{ lineHeight: 1.8 }}>{ruins.techDesc} · {ruins.ageDesc}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── SPECIES CARD ─────────────────────────────────────────────────────────────
function SpeciesCard({ species, index, onRename }) {
  const dispColor = species.disposition === 'Openly Hostile' ? C.DANGER : species.disposition === 'Welcoming' ? C.HABITABLE : C.PRIMARY;
  return (
    <div style={{ background: C.PANEL_ALT, border: `1px solid ${C.HABITABLE}33`, borderRadius: 3, padding: '12px 14px', marginBottom: 8 }}>
      <div className="flex-row flex-wrap gap-md" style={{ marginBottom: 12 }}>
        <EditableName
          value={species.name || ''}
          placeholder="SPECIES NAME..."
          emptyText={`Species ${index + 1}`}
          onCommit={onRename}
          color={C.TEXT}
          emptyColor={C.HABITABLE}
          fontSize={14}
          letterSpacing={2}
        />
        <Tag color={C.HABITABLE}>{species.tech}</Tag>
        <Tag color={dispColor}>{species.disposition}</Tag>
      </div>
      {species.port && (
        <div style={{ marginTop: -4, marginBottom: 12, fontSize: 13, color: C.TEXT_DIM }}>
          PORT: <span style={{ color: C.PRIMARY }}>{species.port}</span>
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px 24px', marginBottom: 12 }}>
        <DataPair label="Biological Origin" value={species.origin}        color={C.TEXT}/>
        <DataPair label="Body Plan"         value={species.bodyPlan}      color={C.TEXT}/>
        <DataPair label="Primary Sense"     value={species.primarySense}  color={C.TEXT}/>
        <DataPair label="Social Structure"  value={species.social}        color={C.TEXT}/>
      </div>
      <div className="note-block" style={{ borderLeftColor: `${C.HABITABLE}44`, marginBottom: 10 }}>
        <span className="value" style={{ lineHeight: 1.8 }}>
          {species.originDesc} · {species.bodyPlanDesc} · {species.senseDesc} · {species.socialDesc}
        </span>
      </div>
      {species.traits.length > 0 && (
        <div>
          <span className="label">DISTINCTIVE TRAITS</span>
          <div className="flex-wrap gap-sm" style={{ marginTop: 6 }}>
            {species.traits.map((t, i) => <Tag key={i} color={C.EXOTIC}>{t}</Tag>)}
          </div>
        </div>
      )}
    </div>
  );
}

function KuiperCard({ belt, selected = false, onSelect }) {
  return (
    <div
      className={selected ? 'world-card world-card--selected' : 'world-card'}
      data-world-id={KUIPER_ID}
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      onClick={() => onSelect?.()}
      onKeyDown={event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect?.();
        }
      }}
      style={{ ...cardStyle(false, C.COLD), cursor: 'pointer' }}
    >
      <div style={{ ...lockStripeStyle(false, C.COLD), minHeight: 64 }} />
      <div className="world-card-body">
        <div className="world-head flex-row flex-wrap gap-md">
          <div className="world-identity">
            <span style={{ fontSize: 15, color: C.COLD }}>Kuiper Belt</span>
            <Tag color={C.COLD}>{belt.stirred ? 'STIRRED' : 'UNSTIRRED'}</Tag>
            <span style={{ fontSize: 12, color: C.TEXT_DIM }}>{belt.span}</span>
          </div>
        </div>
        <p className="body-text" style={{ margin: '8px 0 0' }}>{belt.detail}</p>
      </div>
    </div>
  );
}

// ─── SYSTEM OVERVIEW ─────────────────────────────────────────────────────────
function SystemOverview({ system, isNeighbor, onBack, onRename }) {
  const [copied, setCopied] = useState(null);
  const habitable    = habitableCount(system);
  const totalSpecies = sapientCount(system);
  const relation     = livingWorldsRelation(system);
  const diskTilt     = diskTiltLabel(system);
  const outerBelt    = outerBeltLabel(system);

  const copyText = (text, label) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(label);
      setTimeout(() => setCopied(null), 2000);
    });
  };

  return (
    <div className="sheet-overview" style={panelStyle()}>
      {isNeighbor && (
        <div className="flex-row gap-sm" style={{ marginBottom: 12, paddingBottom: 10, borderBottom: `1px solid ${C.BORDER}` }}>
          <button onClick={onBack} style={navBtn(false, C.PRIMARY, true)}>← Back to Primary System</button>
          <span style={{ fontSize: 10, color: C.TEXT_FAINT, letterSpacing: 2 }}>NEIGHBOR SYSTEM</span>
        </div>
      )}

      <div style={{ marginBottom: 12 }}>
        <EditableName
          value={system.name || ''}
          placeholder="SYSTEM NAME..."
          emptyText="UNNAMED SYSTEM"
          onCommit={onRename}
          color={C.TEXT}
          fontSize={16}
          letterSpacing={3}
        />
      </div>

      {system.seed && !system.isRoguePlanet && !isNeighbor && (
        <div className="flex-row flex-wrap gap-sm" style={{ marginBottom: 12, padding: '8px 10px', background: C.PANEL_ALT, border: `1px solid ${C.BORDER}`, borderRadius: 3 }}>
          <span className="label">SEED</span>
          <span className="value" style={{ letterSpacing: 2 }}>{system.seed}</span>
          <span className="hint">· {system.starCount ?? system.stars.length} star{(system.starCount ?? system.stars.length) !== 1 ? 's' : ''}</span>
          <div style={{ flex: 1 }}/>
          <button type="button" onClick={() => copyText(system.seed, 'seed')} style={navBtn(copied === 'seed', C.PRIMARY, true)}>
            {copied === 'seed' ? '✓ COPIED' : 'COPY SEED'}
          </button>
          <button
            type="button"
            onClick={() => copyText(buildSeedShareUrl(system.seed, system.starCount ?? system.stars.length), 'link')}
            style={navBtn(copied === 'link', C.HABITABLE, true)}
          >
            {copied === 'link' ? '✓ COPIED' : 'COPY LINK'}
          </button>
        </div>
      )}

      <div className="flex-wrap gap-xl align-start">
        <div className="sheet-star-summary">
          <div className="stat-label">
            {system.isRoguePlanet ? 'ROGUE PLANET' : system.stars.length === 1 ? 'STAR' : system.stars.length === 2 ? 'BINARY' : 'TRIPLE'}
          </div>
          <div className="flex-row gap-md">
            {system.stars.map((s, i) => (
              <div key={s.id} className="flex-row gap-sm">
                {i > 0 && <span style={{ fontSize: 11, color: C.TEXT_FAINT }}>+</span>}
                <div style={{ width: 14, height: 14, borderRadius: '50%', background: s.color, boxShadow: `0 0 8px ${s.color}88` }}/>
                <span style={{ fontSize: 15, color: s.color }}>{s.spectralClass}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className="stat-label">WORLDS</div>
          <div className="stat-value">{system.worlds.length}</div>
        </div>
        <div>
          <div className="stat-label">HABITABLE</div>
          <div className="stat-value" style={{ color: C.HABITABLE }}>{habitable}</div>
        </div>
        <div>
          <div className="stat-label">SAPIENT SPECIES</div>
          <div className="stat-value" style={{ color: C.EXOTIC }}>{totalSpecies}</div>
        </div>
        <div className="sheet-hz-summary">
          <div className="stat-label">HABITABLE ZONE</div>
          <div style={{ fontSize: 15, color: C.HABITABLE }}>{system.isRoguePlanet ? 'None' : `${system.hz.inner}–${system.hz.outer} AU`}</div>
          {system.stars.length > 1 && !system.isRoguePlanet && (
            <div className="hint" style={{ marginTop: 4, maxWidth: 220 }}>
              Combined luminosity. Per-star HZ on star cards below.
            </div>
          )}
        </div>
      </div>
      {relation && (
        <p className="body-text" style={{ margin: '12px 0 0' }}>{relation.text}</p>
      )}
      {diskTilt && (
        <p className="body-text" style={{ margin: '12px 0 0' }}>{diskTilt}</p>
      )}
      {outerBelt && (
        <p className="body-text" style={{ margin: '12px 0 0' }}>{outerBelt}</p>
      )}
      {dysonLabel(system) && (
        <p className="body-text" style={{ margin: '12px 0 0' }}>{dysonLabel(system)}</p>
      )}
    </div>
  );
}

// ─── ARCHIVE PANEL ────────────────────────────────────────────────────────────
function ArchivePanel({ archive, query, onQueryChange, onRestore, onDelete }) {
  const filtered = archive.filter(entry => archiveEntryMatchesQuery(entry, query));

  if (!archive.length) return (
    <div style={{ textAlign: 'center', padding: '32px 0' }}>
      <div className="value" style={{ marginBottom: 8 }}>NO SAVED SYSTEMS</div>
      <div className="hint">Use ↓ SAVE SYSTEM in the system view to archive a system</div>
    </div>
  );

  return (
    <>
      <div style={{ marginBottom: 14 }}>
        <input
          type="search"
          value={query}
          onChange={e => onQueryChange(e.target.value)}
          placeholder="Search name, seed, spectral class (e.g. G, K+M)..."
          style={{
            width: '100%',
            background: C.PANEL_ALT,
            border: `1px solid ${C.BORDER}`,
            borderRadius: 3,
            color: C.TEXT,
            fontFamily: 'inherit',
            fontSize: 13,
            letterSpacing: 1,
            padding: '8px 12px',
            outline: 'none',
          }}
        />
        {query.trim() && (
          <div className="hint" style={{ marginTop: 6 }}>
            {filtered.length} of {archive.length} matching
          </div>
        )}
      </div>

      {!filtered.length ? (
        <div style={{ textAlign: 'center', padding: '24px 0' }}>
          <div className="value" style={{ marginBottom: 8 }}>NO MATCHES</div>
          <div className="hint">Try a different search term</div>
        </div>
      ) : (
    <div className="flex-col gap-sm">
      {filtered.map((entry) => (
        <div key={entry.id} className="panel">
          <div className="flex-row flex-wrap gap-sm" style={{ marginBottom: 8 }}>
            <div className="flex-row gap-xs">
              {entry.summary.stars.map((s, si) => (
                <div key={si} style={{ width: si === 0 ? 12 : 9, height: si === 0 ? 12 : 9, borderRadius: '50%', background: s.color, boxShadow: `0 0 6px ${s.color}88` }}/>
              ))}
            </div>
            <span style={{ fontSize: 14, color: entry.system.name ? C.TEXT : C.TEXT_FAINT, letterSpacing: 2, flex: 1 }}>
              {entry.system.name || 'UNNAMED SYSTEM'}
            </span>
            <button onClick={() => onRestore(entry)} style={navBtn(false, C.PRIMARY, true)}>RESTORE</button>
            <button onClick={() => onDelete(entry.id)} style={navBtn(false, C.DANGER, true)}>✕</button>
          </div>
          <div className="flex-wrap gap-lg" style={{ marginBottom: 6 }}>
            <span className="label">{entry.summary.stars.map(s => s.spectralClass).join('+')}</span>
            <span className="label">{entry.summary.worldCount} worlds</span>
            {entry.summary.habitableCount > 0 && (
              <span className="label" style={{ color: C.HABITABLE }}>{entry.summary.habitableCount} habitable</span>
            )}
            {entry.summary.speciesCount > 0 && (
              <span className="label" style={{ color: C.EXOTIC }}>{entry.summary.speciesCount} species</span>
            )}
            {entry.system?.seed && (
              <span className="label" style={{ color: C.TEXT_FAINT }}>seed:{entry.system.seed}</span>
            )}
          </div>
          <div style={{ fontSize: 10, color: C.TEXT_FAINT }}>
            {new Date(entry.timestamp).toLocaleString()}
          </div>
        </div>
      ))}
    </div>
      )}
    </>
  );
}

// ─── STAR COUNT CONTROL ───────────────────────────────────────────────────────
function StarCountControl({ count, onChange }) {
  return (
    <div className="flex-row gap-md">
      <span style={{ fontSize: 13, color: C.TEXT_DIM, letterSpacing: 2 }}>SYSTEM TYPE</span>
      {['Single', 'Binary', 'Triple'].map((label, i) => (
        <button key={label} onClick={() => onChange(i + 1)} style={navBtn(count === i + 1, C.PRIMARY, true)}>{label}</button>
      ))}
    </div>
  );
}

// ─── EXPORT / IMPORT PANEL ────────────────────────────────────────────────────
function ExportPanel({ system, onImport }) {
  const [copied, setCopied] = useState(false);
  const [importMsg, setImportMsg] = useState(null);

  const dl = (content, type, ext) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `armillary-${Date.now()}.${ext}`; a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = parseImportedJson(reader.result);
      if (!result.ok) {
        setImportMsg({ ok: false, text: result.error });
        setTimeout(() => setImportMsg(null), 5000);
        return;
      }
      onImport(result.system);
      setImportMsg({ ok: true, text: 'System imported successfully.' });
      setTimeout(() => setImportMsg(null), 3000);
    };
    reader.readAsText(file);
  };

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button onClick={() => dl(serializeSystemExport(system), 'application/json', 'json')} style={navBtn(false, C.PRIMARY)}>⬇ Export JSON</button>
        <button onClick={() => dl(generateTextSummary(system), 'text/plain', 'txt')} style={navBtn(false, C.PRIMARY)}>⬇ Export Text</button>
        <button onClick={() => { navigator.clipboard.writeText(generateTextSummary(system)).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }); }} style={navBtn(copied, C.HABITABLE)}>
          {copied ? '✓ Copied!' : '⎘ Copy Text'}
        </button>
        <button onClick={() => document.getElementById('armillary-import-file')?.click()} style={navBtn(false, C.EXOTIC)}>⬆ Import JSON</button>
        <input id="armillary-import-file" type="file" accept=".json,application/json" style={{ display: 'none' }} onChange={handleImportFile}/>
      </div>
      {importMsg && (
        <div style={{ marginTop: 10, fontSize: 12, color: importMsg.ok ? C.HABITABLE : C.DANGER, letterSpacing: 1 }}>
          {importMsg.text}
        </div>
      )}
      <div className="hint" style={{ marginTop: 10 }}>
        JSON export includes full system data for exact restore via Import. Use From seed to reproduce a roll; Generate New always rolls fresh.
      </div>
    </div>
  );
}

// ─── STORAGE ─────────────────────────────────────────────────────────────────
const MAX_SAVED = 50;

const saveSystem = s => { try { localStorage.setItem('armillary_current', JSON.stringify(s)); } catch {} };
const loadSystem = () => { try { const s = localStorage.getItem('armillary_current'); return s ? JSON.parse(s) : null; } catch { return null; } };

const loadArchive  = () => { try { const s = localStorage.getItem('armillary_archive'); return s ? JSON.parse(s) : []; } catch { return []; } };
const saveArchive  = a => { try { localStorage.setItem('armillary_archive', JSON.stringify(a)); } catch {} };

function sapientCount(system) {
  return (system.worlds || []).reduce((sum, world) => {
    const onMoons = (world.moons || []).reduce((n, moon) => n + (moon.species?.length || 0), 0);
    return sum + (world.species?.length || 0) + onMoons;
  }, 0);
}

function buildSummary(system) {
  return {
    stars:         system.stars.map(s => ({ spectralClass: s.spectralClass, color: s.color })),
    worldCount:    system.worlds.length,
    habitableCount: habitableCount(system),
    speciesCount:  sapientCount(system),
    seed:          system.seed || null,
  };
}

function readUrlSeedParams() {
  const params = new URLSearchParams(window.location.search);
  const seed = params.get('seed')?.trim();
  if (!seed) return null;
  const parsed = parseInt(params.get('stars') || '1', 10);
  const starCount = Math.min(3, Math.max(1, Number.isFinite(parsed) ? parsed : 1));
  return { seed, starCount };
}

// Opened neighbors are stored on the primary system. Ejected bodies are
// stored on their own and are already a saved roll, so the page treats
// both as systems that can be returned to.
function openedNeighborMap(system) {
  if (!system) return {};
  const map = {};
  for (const [id, neighborSystem] of Object.entries(system.explored || {})) {
    if (neighborSystem && typeof neighborSystem === 'object') map[id] = neighborSystem;
  }
  for (const entry of system.ejected || []) {
    if (entry?.neighbor?.id && entry.rogueSystem) map[entry.neighbor.id] = entry.rogueSystem;
  }
  return map;
}

// Write a neighbor roll back onto the primary. An ejected body stays on
// system.ejected. Any other opened neighbor stays on system.explored.
function rememberOpened(primary, neighborId, neighborSystem) {
  if (primary.ejected?.some(entry => entry.neighbor?.id === neighborId)) {
    return {
      ...primary,
      ejected: primary.ejected.map(entry => (
        entry.neighbor.id === neighborId ? { ...entry, rogueSystem: neighborSystem } : entry
      )),
    };
  }
  return {
    ...primary,
    explored: { ...(primary.explored || {}), [neighborId]: neighborSystem },
  };
}

function createInitialAppState() {
  const url = readUrlSeedParams();
  if (url) {
    const system = generateSystem({ seed: url.seed, starCount: url.starCount });
    window.history.replaceState({}, '', window.location.pathname);
    return { system, starCount: url.starCount, seedInput: url.seed, neighborSystems: {} };
  }
  const saved = loadSystem();
  const starCount = saved?.stars?.length || saved?.starCount || 1;
  return {
    system:  saved || generateSystem({ starCount: 1 }),
    starCount,
    seedInput: saved?.seed || '',
    neighborSystems: openedNeighborMap(saved),
  };
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [initial] = useState(createInitialAppState);
  const [system,           setSystem]           = useState(initial.system);
  const [starCount,        setStarCount]        = useState(initial.starCount);
  const [seedInput,        setSeedInput]        = useState(initial.seedInput);
  const [neighborSystems,  setNeighborSystems]  = useState(initial.neighborSystems || {});
  const [activeNeighborId, setActiveNeighborId] = useState(null);
  const [view,             setView]             = useState('system');
  const [booted,           setBooted]           = useState(false);
  const [notesFresh,      setNotesFresh]       = useState(() => !releaseAlreadySeen());
  const openNotes = () => {
    markReleaseSeen();
    setNotesFresh(false);
    setView('updates');
  };
  const [archive,          setArchive]          = useState(() => loadArchive());
  const [archiveQuery,     setArchiveQuery]     = useState('');
  const [pendingWorldEdit, setPendingWorldEdit] = useState(null);
  const [pendingInsert, setPendingInsert] = useState(null);
  const [selection, setSelection] = useState(null);
  const [litZones, setLitZones] = useState([]);
  const [mapWide, setMapWide] = useState(false);
  const [focusToken, setFocusToken] = useState(0);
  const [focusMoonId, setFocusMoonId] = useState(null);
  const clearPendingEdits = () => {
    setPendingWorldEdit(null);
    setPendingInsert(null);
  };

  // `system` is the generated primary. Exploring a neighbor shows a separate
  // view and leaves the primary in place. The first roll is written onto
  // the primary and saved, so a refresh returns to it. An ejected world is
  // already stored that way. A seed does not include opened neighbors.
  const active     = activeNeighborId ? (neighborSystems[activeNeighborId] || system) : system;
  const isNeighbor = !!activeNeighborId;
  const selectedWorldId = selection?.systemId === active.id ? selection.worldId : null;

  const selectWorld = (id, source) => {
    setFocusMoonId(null);
    setSelection({ systemId: active.id, worldId: id });
    if (source === 'card') {
      setFocusToken(token => token + 1);
      return;
    }
    revealRecord(id);
  };

  const selectMoon = (worldId, moonId, source = 'card') => {
    setSelection({ systemId: active.id, worldId });
    setFocusMoonId(moonId);
    setFocusToken(token => token + 1);
    if (source === 'orrery') {
      revealRecord(worldId, moonId);
      return;
    }
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    document.querySelector('.sheet-orrery')?.scrollIntoView({ block: 'nearest', behavior });
  };

  const updateActive = useCallback(s => {
    if (activeNeighborId) {
      setNeighborSystems(prev => ({ ...prev, [activeNeighborId]: s }));
      setSystem(prev => {
        const next = rememberOpened(prev, activeNeighborId, s);
        saveSystem(next);
        return next;
      });
    } else {
      setSystem(s);
      saveSystem(s);
    }
  }, [activeNeighborId]);

  const handleGenerate  = () => {
    const s = generateSystem({ starCount });
    setSystem(s);
    setSeedInput('');
    saveSystem(s);
    setActiveNeighborId(null);
    setNeighborSystems({});
    clearPendingEdits();
  };

  const handleSol = () => {
    const s = generateSolSystem();
    setSystem(s);
    setStarCount(1);
    setSeedInput('');
    saveSystem(s);
    setActiveNeighborId(null);
    setNeighborSystems({});
    clearPendingEdits();
  };

  const handleName = () => updateActive(fillEmptyNames(active));

  const handleGenerateFromSeed = () => {
    const trimmed = seedInput.trim();
    if (!trimmed) return;
    const s = generateSystem({ starCount, seed: trimmed });
    setSystem(s);
    saveSystem(s);
    setActiveNeighborId(null);
    setNeighborSystems({});
    clearPendingEdits();
  };
  const handleRedraw    = () => {
    clearPendingEdits();
    updateActive(redrawSystem(active, { redrawnStarCount: starCount }));
  };
  const handleUnlockAll = () => updateActive({ ...active, neighborhood: { ...active.neighborhood, locked: false }, stars: active.stars.map(s => ({ ...s, locked: false })), worlds: active.worlds.map(w => ({ ...w, locked: false })) });

  const handleLockNbhd   = () => updateActive({ ...active, neighborhood: { ...active.neighborhood, locked: !active.neighborhood.locked } });
  const handleRedrawNbhd = () => {
    const fresh = generateSystem({ starCount });
    const next = { ...active, neighborhood: fresh.neighborhood };
    delete next.explored;
    updateActive(next);
    setNeighborSystems(prev => {
      const kept = {};
      for (const entry of active.ejected || []) {
        const id = entry?.neighbor?.id;
        if (id && prev[id]) kept[id] = prev[id];
      }
      return kept;
    });
  };

  // An ejected neighbor opens the body that left. A star or rogue planet
  // opens the roll already saved on this system. The first visit rolls one
  // and writes it onto the primary.
  const handleNavigate = (neighbor) => {
    clearPendingEdits();
    let ns = neighborSystems[neighbor.id];
    if (!ns) {
      const ejectedEntry = (system.ejected || []).find(entry => entry.neighbor.id === neighbor.id);
      const saved = system.explored?.[neighbor.id];
      ns = ejectedEntry
        ? ejectedEntry.rogueSystem
        : saved
          ? saved
          : neighbor.objectType === 'Rogue Planet'
            ? generateRoguePlanetSystem()
            : generateSystem({ starCount: 1, primarySpectralClass: neighbor.spectralClass });
      setNeighborSystems(prev => ({ ...prev, [neighbor.id]: ns }));
      if (!ejectedEntry && !saved) {
        const next = rememberOpened(system, neighbor.id, ns);
        setSystem(next);
        saveSystem(next);
      }
    }
    setActiveNeighborId(neighbor.id);
    if (!ns?.isRoguePlanet && neighbor.objectType !== 'Rogue Planet') {
      setStarCount(ns?.stars?.length || 1);
    }
  };

  const handleBack = () => {
    clearPendingEdits();
    setActiveNeighborId(null);
    setStarCount(system.stars.length);
    setSeedInput(system.seed || '');
  };

  const handleLockStar   = useCallback(id => updateActive({ ...active, stars: active.stars.map(s => s.id === id ? { ...s, locked: !s.locked } : s) }), [active, updateActive]);
  const handleRedrawStar = useCallback(id => {
    updateActive(redrawStar(active, id));
  }, [active, updateActive]);

  const handleLockWorld   = useCallback(id => {
    setPendingWorldEdit(pending => pending?.id === id ? null : pending);
    updateActive({ ...active, worlds: active.worlds.map(w => w.id === id ? { ...w, locked: !w.locked } : w) });
  }, [active, updateActive]);
  const handleRedrawWorld = useCallback(id => {
    setPendingWorldEdit(pending => pending?.id === id ? null : pending);
    updateActive(redrawWorld(active, id));
  }, [active, updateActive]);
  const handleConfirmCrush = useCallback(id => {
    setPendingWorldEdit(null);
    updateActive(crushWorld(active, id));
  }, [active, updateActive]);
  const handleConfirmEject = useCallback(id => {
    setPendingWorldEdit(null);
    updateActive(ejectWorld(active, id));
  }, [active, updateActive]);
  const handleConfirmDestroy = useCallback(id => {
    setPendingWorldEdit(null);
    updateActive(destroyBelt(active, id));
  }, [active, updateActive]);
  const handleConfirmInsert = useCallback(au => {
    setPendingInsert(null);
    setPendingWorldEdit(null);
    updateActive(insertWorld(active, au));
  }, [active, updateActive]);

  const handleSpecies = useCallback(id => updateActive({ ...active, worlds: active.worlds.map(w => w.id === id ? regenerateSpeciesForWorld(w, active.stars) : w) }), [active, updateActive]);
  const handleMoonSpecies = useCallback((worldId, moonId) => updateActive({
    ...active,
    worlds: active.worlds.map(world => world.id === worldId ? regenerateMoonSpecies(world, moonId) : world),
  }), [active, updateActive]);

  const handleRename = (name) => {
    updateActive({ ...active, name });
  };

  const handleRenameComet = useCallback((id, name) => {
    updateActive({
      ...active,
      comets: (active.comets || []).map(comet => comet.id === id ? { ...comet, name } : comet),
    });
  }, [active, updateActive]);

  const handleRenameWorld = useCallback((id, name) => {
    updateActive({
      ...active,
      worlds: active.worlds.map(world => world.id === id ? { ...world, name } : world),
    });
  }, [active, updateActive]);

  const handleRenameStar = useCallback((id, name) => {
    updateActive({
      ...active,
      stars: active.stars.map(star => star.id === id ? { ...star, name } : star),
    });
  }, [active, updateActive]);

  const handleRenameMoon = useCallback((worldId, moonId, name) => {
    updateActive({
      ...active,
      worlds: active.worlds.map(world => world.id === worldId ? {
        ...world,
        moons: (world.moons || []).map(moon => moon.id === moonId ? { ...moon, name } : moon),
      } : world),
    });
  }, [active, updateActive]);

  const handleRenameSpecies = useCallback((worldId, speciesId, name) => {
    updateActive({
      ...active,
      worlds: active.worlds.map(world => {
        if (world.id !== worldId) return world;
        const onWorld = (world.species || []).some(species => species.id === speciesId);
        if (onWorld) {
          return {
            ...world,
            species: world.species.map(species => species.id === speciesId ? { ...species, name } : species),
          };
        }
        return {
          ...world,
          moons: (world.moons || []).map(moon => ({
            ...moon,
            species: (moon.species || []).map(species => species.id === speciesId ? { ...species, name } : species),
          })),
        };
      }),
    });
  }, [active, updateActive]);

  const handleSaveToArchive = () => {
    const record = isNeighbor ? rememberOpened(system, activeNeighborId, active) : system;
    const entry = {
      id:        crypto.randomUUID(),
      timestamp: Date.now(),
      system:    record,
      summary:   buildSummary(record),
    };
    const updated = [entry, ...archive].slice(0, MAX_SAVED);
    setArchive(updated);
    saveArchive(updated);
  };

  const handleRestoreFromArchive = (entry) => {
    setSystem(entry.system);
    saveSystem(entry.system);
    setStarCount(entry.system.starCount ?? entry.system.stars.length);
    setSeedInput(entry.system.seed || '');
    setActiveNeighborId(null);
    setNeighborSystems(openedNeighborMap(entry.system));
    clearPendingEdits();
    setView('system');
  };

  const handleImportSystem = (imported) => {
    setSystem(imported);
    saveSystem(imported);
    setStarCount(imported.starCount ?? imported.stars?.length ?? 1);
    setSeedInput(imported.seed || '');
    setActiveNeighborId(null);
    setNeighborSystems(openedNeighborMap(imported));
    clearPendingEdits();
    setView('system');
  };

  const handleDeleteFromArchive = (id) => {
    const updated = archive.filter(e => e.id !== id);
    setArchive(updated);
    saveArchive(updated);
  };

  const starLabels = active.stars.length === 1 ? ['Primary Star'] : active.stars.map((_, i) => `Star ${String.fromCharCode(65 + i)}`);

  return (
    <div className={booted && view === 'system' ? 'app-root app-root--sheet' : 'app-root'} style={{ minHeight: '100vh' }}>
      <link href="https://fonts.googleapis.com/css2?family=Share+Tech+Mono&display=swap" rel="stylesheet"/>

      {/* BOOT SEQUENCE */}
      {!booted && <BootSequence onComplete={() => setBooted(true)}/>}

      {/* HEADER */}
      <div style={{ background: '#060a0f', borderBottom: `2px solid ${C.BORDER_HI}`, position: 'sticky', top: 0, zIndex: 10 }}>
        <div className="app-banner-row app-banner-inner flex-row flex-wrap gap-sm">
          <div style={{ width: 4, background: C.PRIMARY, marginRight: 16, flexShrink: 0, alignSelf: 'stretch', minHeight: 38 }}/>
          <div className="flex-row flex-1" style={{ minWidth: 160 }}>
            <div>
              <div style={{ fontSize: 16, color: C.PRIMARY, letterSpacing: 5 }}>ARMILLARY</div>
              <div style={{ fontSize: 8, color: C.TEXT_FAINT, letterSpacing: 3 }}>STELLAR SYSTEM GENERATOR</div>
            </div>
          </div>
          <div className="flex-row flex-wrap gap-sm">
            <button onClick={() => setView('system')}  style={navBtn(view === 'system')}>SYSTEM</button>
            <button onClick={() => setView('archive')} style={navBtn(view === 'archive')}>ARCHIVE{archive.length > 0 ? ` (${archive.length})` : ''}</button>
            <button onClick={openNotes} style={navBtn(view === 'updates')} aria-label={notesFresh ? "What's new, unread" : "What's new"}>
              WHAT'S NEW
              {notesFresh && <span className="nav-fresh" aria-hidden="true" />}
            </button>
            <button onClick={() => setView('about')}   style={navBtn(view === 'about')}>ABOUT</button>
            <div style={{ width: 1, height: 24, background: C.BORDER, margin: '0 4px' }}/>
            <a href={KOFI_URL} target="_blank" rel="noopener noreferrer" style={{ ...navBtn(false, '#FF6B6B'), textDecoration: 'none', fontSize: 10 }}>☕ Support</a>
          </div>
        </div>
      </div>

      <div className="container">

        {view === 'system' && (
          <div className="system-view">
          <div className="system-chrome">
          {/* Controls */}
          <div className="system-controls flex-row flex-wrap" style={{ gap: 10, marginBottom: 16, padding: '12px 16px', background: C.PANEL, border: `1px solid ${C.BORDER}`, borderRadius: 4 }}>
            {!active.isRoguePlanet && <StarCountControl count={starCount} onChange={setStarCount}/>}
            {isNeighbor && (
              <span style={{ fontSize: 11, color: C.TEXT_FAINT, letterSpacing: 1 }}>
                {active.isRoguePlanet
                  ? <><WorldMark kind="drift" size={14} /> ROGUE PLANET — no host star</>
                  : `— NEIGHBOR · ${active.stars[0]?.spectralClass} origin`}
              </span>
            )}
            {!isNeighbor && (
              <>
              <input
                type="text"
                value={seedInput}
                onChange={e => setSeedInput(e.target.value.replace(/\s+/g, '-').slice(0, 32))}
                onKeyDown={e => { if (e.key === 'Enter') handleGenerateFromSeed(); }}
                placeholder="Seed (optional)"
                title="Enter a seed and click From seed to reproduce a roll"
                style={{
                  background: C.PANEL_ALT,
                  border: `1px solid ${C.BORDER}`,
                  borderRadius: 3,
                  color: C.TEXT,
                  fontSize: 12,
                  letterSpacing: 1,
                  padding: '5px 10px',
                  width: 160,
                  outline: 'none',
                }}
              />
              <button
                type="button"
                onClick={handleGenerateFromSeed}
                disabled={!seedInput.trim()}
                style={navBtn(false, C.TEXT_DIM, true)}
                title="Generate using the seed above (same star count)"
              >
                From seed
              </button>
              </>
            )}
            <div style={{ flex: 1 }}/>
            {!isNeighbor && <button onClick={handleGenerate} style={{ ...navBtn(false, C.HABITABLE), fontWeight: 700 }}>⚡ Generate New</button>}
            {!isNeighbor && (
              <button
                type="button"
                onClick={handleSol}
                style={navBtn(false, C.STAR_G || C.PRIMARY)}
                title="Load the Sun, the planets, the belts, and the named neighbors. The bodies stay locked."
              >
                Generate Sol
              </button>
            )}
            <button
              type="button"
              onClick={handleName}
              style={navBtn(false, C.PRIMARY)}
              title="Fill empty names. The star names the worlds. Comets get their own names. Species use their own pattern."
            >
              Add Names
            </button>
            {!active.isRoguePlanet && <button onClick={handleRedraw} style={navBtn(false, C.PRIMARY)}>↻ Redraw Free</button>}
            <button onClick={handleUnlockAll}       style={navBtn(false, C.TEXT_DIM, true)}>⊘ Unlock All</button>
            <button onClick={handleSaveToArchive}   style={navBtn(false, C.EXOTIC)}>↓ Save System</button>
          </div>

          {/* Star count change notice */}
          {!active.isRoguePlanet && starCount !== active.stars.length && (
            <div className="flex-row flex-wrap" style={{
              gap: 12, marginBottom: 14, padding: '10px 14px',
              background: C.HAZARD + '11', border: `1px solid ${C.HAZARD}55`, borderRadius: 4,
            }}>
              <span style={{ fontSize: 12, color: C.HAZARD, flex: 1 }}>
                ⚠ SYSTEM TYPE CHANGED TO {['','SINGLE','BINARY','TRIPLE'][starCount]}
                {isNeighbor ? ' for this neighbor' : ''} — this will add or remove stars and redraw unlocked worlds
              </span>
              <button onClick={handleRedraw}                    style={{ ...navBtn(false, C.HAZARD), fontSize: 11 }}>↻ Apply & Redraw</button>
              <button onClick={() => setStarCount(active.stars.length)} style={{ ...navBtn(false, C.TEXT_DIM, true), fontSize: 11 }}>✕ Revert</button>
            </div>
          )}
          </div>

          <div className={mapWide ? 'system-sheet system-sheet--map-wide' : 'system-sheet'}>
          <div className="sheet-reference">
          <SystemOverview system={active} isNeighbor={isNeighbor} onBack={handleBack} onRename={handleRename}/>

          {!isNeighbor && (
            <div className="sheet-neighborhood">
            <NeighborhoodCard
              neighborhood={active.neighborhood}
              ejected={active.ejected || []}
              onLock={handleLockNbhd}
              onRedraw={handleRedrawNbhd}
              onNavigate={handleNavigate}
              exploredSystems={neighborSystems}
            />
            </div>
          )}

          <div className={active.isRoguePlanet ? 'sheet-star-block sheet-star-block--rogue' : 'sheet-star-block'}>
            {active.isRoguePlanet ? (
              <div style={{ padding: '12px 16px', background: C.PANEL, border: `1px solid ${C.PRIMARY}33`, borderRadius: 4 }}>
                <div className="flex-row gap-sm" style={{ marginBottom: 10 }}>
                  <WorldMark kind="drift" size={20} />
                  <Label color={C.PRIMARY}>Rogue Planetary Body</Label>
                </div>
                <div className="body-text" style={{ color: C.TEXT_DIM, lineHeight: 1.9 }}>
                  {active.ejectedFrom
                    ? ejectedOriginSentence(active)
                    : `No host star. This body drifts through interstellar space unbound to any stellar system. Surface temperature approaches absolute zero. Any liquid water would require subsurface geothermal heating from residual radioactive decay — a Europa-like scenario in permanent darkness.`}
                </div>
                <div className="flex-wrap gap-md" style={{ marginTop: 10 }}>
                  <Tag color={C.COLD}>No Solar Energy</Tag>
                  <Tag color={C.COLD}>Geothermal Only</Tag>
                  <Tag color={C.TEXT_DIM}>No Habitable Zone</Tag>
                </div>
              </div>
            ) : (
              <>
                <div className={active.stars.length === 1 ? 'sheet-star-heading sheet-star-heading--single' : 'sheet-star-heading'}>
                  <div className="flex-row flex-wrap" style={{ gap: 10 }}>
                    <Label color={C.PRIMARY}>
                      {active.stars.length === 1 ? 'Primary Star' : active.stars.length === 2 ? 'Binary System' : 'Triple System'}
                    </Label>
                    {active.stars.length > 1 && (
                      <span className="hint">
                        — habitable zone calculated from combined luminosity of all stars
                      </span>
                    )}
                  </div>
                  {active.stars.length > 1 && formatSeparation(active.separation).map(line => (
                    <div key={line} style={{ marginTop: 6, fontSize: 13, color: C.TEXT_DIM }}>{line}</div>
                  ))}
                </div>
                <div className="sheet-stars flex-wrap" style={{ gap: 10, marginTop: 10 }}>
                  {active.stars.map((star, i) => (
                    <StarCard
                      key={star.id}
                      star={star}
                      label={starLabels[i]}
                      dyson={i === 0 ? active.dyson : null}
                      onLock={handleLockStar}
                      onRedraw={() => handleRedrawStar(star.id)}
                      onRename={name => handleRenameStar(star.id, name)}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          {/* HZ bar */}
          {!active.isRoguePlanet && (
            <div className={active.stars.length === 1 ? 'sheet-hz sheet-hz--single flex-row flex-wrap' : 'sheet-hz flex-row flex-wrap'} style={{ gap: 16, padding: '10px 14px', background: C.PANEL, border: `1px solid ${C.HABITABLE}44`, borderRadius: 4 }}>
              <Label color={C.HABITABLE}>Habitable Zone</Label>
              <span style={{ fontSize: 15, color: C.HABITABLE }}>{active.hz.inner} – {active.hz.outer} AU</span>
              <span className="hint">
                {active.stars.length > 1
                  ? 'Combined luminosity of all stars. Per-star range is on each star above.'
                  : 'Liquid water range (combined luminosity)'}
              </span>
            </div>
          )}
          </div>

          {/* Center column. A rogue leaves it empty, and the grid stays two columns. */}
          <div className="sheet-orrery" data-sheet-slot="orrery">
            {!active.isRoguePlanet && active.stars?.length > 0 && (
              <Orrery
                system={active}
                selectedId={selectedWorldId}
                focusToken={focusToken}
                focusMoonId={focusMoonId}
                litZones={litZones}
                onSelect={id => selectWorld(id, 'orrery')}
                onSelectMoon={(worldId, moonId) => selectMoon(worldId, moonId, 'orrery')}
                onClear={() => setSelection(null)}
                onMapWide={setMapWide}
              />
            )}
          </div>

          <div className="sheet-worlds">
          <div style={{ marginBottom: 16 }}>
            <div className="flex-between flex-wrap gap-md" style={{ marginBottom: 10 }}>
              <Label color={C.PRIMARY}>Planetary Bodies ({active.worlds.length})</Label>
              <div className="flex-row flex-wrap gap-md">
                {Object.entries(ZONE_COLORS).map(([zone, color]) => {
                  const on = litZones.includes(zone);
                  const style = navBtn(on, color, true);
                  style.color = color;
                  style.padding = '2px 8px';
                  style.letterSpacing = '1px';
                  const name = zone.replace('_', ' ').toLowerCase();
                  return (
                    <button
                      key={zone}
                      type="button"
                      aria-pressed={on}
                      title={`${on ? 'Hide' : 'Show'} the ${name} zone`}
                      onClick={() => setLitZones(current => (
                        current.includes(zone) ? current.filter(item => item !== zone) : [...current, zone]
                      ))}
                      style={style}
                    >
                      {zone.replace('_', ' ')}
                    </button>
                  );
                })}
              </div>
            </div>
            {(() => {
              const slots = active.isRoguePlanet ? [] : insertionSlots(active);
              const after = new Map(slots.filter(slot => slot.afterId).map(slot => [slot.afterId, slot]));
              const leading = slots.find(slot => !slot.afterId) || null;
              const row = slot => slot && (
                <InsertSlot
                  key={`insert-${slot.au}`}
                  slot={slot}
                  armed={pendingInsert === slot.au}
                  onArm={() => { setPendingWorldEdit(null); setPendingInsert(slot.au); }}
                  onConfirm={() => handleConfirmInsert(slot.au)}
                  onCancel={() => setPendingInsert(null)}
                />
              );
              return (
                <>
                  {leading && row(leading)}
                  {active.worlds.map((world, i) => (
                    <div key={world.id}>
                      <WorldCard
                        world={world}
                        worlds={active.worlds}
                        stars={active.stars}
                        separation={active.separation}
                        selected={world.id === selectedWorldId}
                        focusedMoonId={world.id === selectedWorldId ? focusMoonId : null}
                        onSelect={id => selectWorld(id, 'card')}
                        onSelectMoon={selectMoon}
                        index={i}
                        onLock={handleLockWorld}
                        onRedraw={() => handleRedrawWorld(world.id)}
                        onRename={handleRenameWorld}
                        onRenameMoon={handleRenameMoon}
                        onRenameSpecies={handleRenameSpecies}
                        onGenerateSpecies={handleSpecies}
                        onGenerateMoonSpecies={handleMoonSpecies}
                        canRestructure={!active.isRoguePlanet}
                        unbound={!!active.isRoguePlanet}
                        pendingKind={pendingWorldEdit?.id === world.id ? pendingWorldEdit.kind : null}
                        onArmEdit={kind => { setPendingInsert(null); setPendingWorldEdit({ id: world.id, kind }); }}
                        onConfirmCrush={() => handleConfirmCrush(world.id)}
                        onConfirmEject={() => handleConfirmEject(world.id)}
                        onConfirmDestroy={() => handleConfirmDestroy(world.id)}
                        onCancelEdit={() => setPendingWorldEdit(null)}
                      />
                      {row(after.get(world.id))}
                    </div>
                  ))}
                </>
              );
            })()}
            {kuiperBeltCard(active) && (
              <KuiperCard
                belt={kuiperBeltCard(active)}
                selected={selectedWorldId === KUIPER_ID}
                onSelect={() => selectWorld(KUIPER_ID, 'card')}
              />
            )}
          </div>

          {/* Comets */}
          {active.comets?.length > 0 && (
            <div style={{ marginBottom: 16 }}>
              <div className="flex-row gap-sm" style={{ marginBottom: 10 }}>
                <div style={{ width: 40, height: 4, background: C.COLD, borderRadius: 2 }}/>
                <Label color={C.COLD}>Comets ({active.comets.length})</Label>
                <div style={{ flex: 1, height: 4, background: C.COLD + '22', borderRadius: 2 }}/>
              </div>
              <div className="flex-col gap-sm">
                {active.comets.map((c, i) => (
                  <div key={c.id} className="flex-row flex-wrap" style={{ gap: 12, background: C.PANEL, border: `1px solid ${C.COLD}33`, borderRadius: 4, padding: '8px 14px' }}>
                    <span style={{ fontSize: 11, color: C.TEXT_FAINT }}>[C{i + 1}]</span>
                    <EditableName
                      value={c.name || ''}
                      placeholder="COMET NAME..."
                      emptyText="✎ name"
                      onCommit={name => handleRenameComet(c.id, name)}
                      color={C.TEXT}
                      fontSize={13}
                      letterSpacing={1}
                      quiet
                    />
                    <Tag color={C.COLD}>{c.composition}</Tag>
                    <Tag color={C.TEXT_DIM}>{c.periodType}</Tag>
                    <span style={{ fontSize: 12, color: C.TEXT }}>{c.period} yr period</span>
                    <span style={{ fontSize: 11, color: C.TEXT_DIM, flex: 1 }}>{c.compDesc}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div style={{ ...panelStyle(), marginBottom: 24 }}>
            <Label color={C.PRIMARY}>Export System</Label>
            <div style={{ marginTop: 12 }}><ExportPanel system={active} onImport={handleImportSystem}/></div>
          </div>
          </div>
          </div>
          </div>
        )}

        {view === 'archive' && (
          <div>
            <div className="flex-row gap-md" style={{ marginBottom: 14 }}>
              <div style={{ width: 4, height: 44, background: C.EXOTIC, borderRadius: 2 }}/>
              <div style={{ flex: 1, height: 5, background: C.EXOTIC + '22', borderRadius: 3 }}/>
              <div style={{ width: 40, height: 5, background: C.EXOTIC, borderRadius: 3 }}/>
            </div>
            <div className="flex-between" style={{ marginBottom: 14 }}>
              <span style={{ fontSize: 13, color: C.EXOTIC, letterSpacing: 3 }}>
                SYSTEM ARCHIVE · {archive.length} / {MAX_SAVED}
              </span>
              {archive.length > 0 && (
                <button
                  onClick={() => { if (window.confirm('Clear all saved systems?')) { setArchive([]); saveArchive([]); } }}
                  style={navBtn(false, C.DANGER, true)}
                >
                  ✕ Clear All
                </button>
              )}
            </div>
            <ArchivePanel
              archive={archive}
              query={archiveQuery}
              onQueryChange={setArchiveQuery}
              onRestore={handleRestoreFromArchive}
              onDelete={handleDeleteFromArchive}
            />
          </div>
        )}

        {view === 'updates' && (
          <UpdateNotice onBack={() => setView('system')} />
        )}

        {view === 'about' && (
          <div style={{ ...panelStyle(), maxWidth: 660, margin: '0 auto' }}>
            <div style={{ lineHeight: 1.9 }}>
              <div style={{ fontSize: 18, color: C.PRIMARY, letterSpacing: 4, marginBottom: 16 }}>ABOUT ARMILLARY</div>

              <p style={{ marginBottom: 14, color: C.TEXT, fontSize: 14 }}>
                Armillary is a deep star system generator for writers, game masters, and worldbuilders. Generate complete solar systems — stellar data, planetary bodies, habitable zones, and sapient species — in seconds.
              </p>

              <Divider label="METHODOLOGY"/>
              <p style={{ marginBottom: 14, color: C.TEXT, fontSize: 14 }}>
                Generation logic is based on <em>GURPS Space</em> 4th Edition (Steve Jackson Games) stellar and planetary generation tables, supplemented with NASA exoplanet habitability research. Species generation draws on <em>GURPS Aliens</em> biological origin and social structure frameworks. All methodology is used for fan creative purposes with attribution.
              </p>

              <Divider label="HOW TO USE"/>
              <p style={{ marginBottom: 14, color: C.TEXT, fontSize: 14 }}>
                Choose a system type (Single, Binary, Triple) and click Generate New for a fresh random system. Enter a seed and click From seed to reproduce a specific roll. Lock any card to preserve it during redraws.
              </p>

              <Divider label="SUPPORT"/>
              <p style={{ marginBottom: 14, color: C.TEXT, fontSize: 14 }}>
                Armillary is free and no account is required. Your current system saves automatically in your browser. If it's useful to you, a coffee is always appreciated.
              </p>
              <a href={KOFI_URL} target="_blank" rel="noopener noreferrer" style={{ ...navBtn(false, '#FF6B6B'), textDecoration: 'none', display: 'inline-block', fontSize: 13 }}>
                ☕ Buy me a coffee on Ko-fi
              </a>

              <Divider/>
              <p style={{ color: C.TEXT_DIM, fontSize: 13, marginBottom: 8 }}>
                Built by Kummer Wolfe — fiction author and worldbuilder.
              </p>
              <a href={LINKTREE} target="_blank" rel="noopener noreferrer" style={{ ...navBtn(false, C.PRIMARY), textDecoration: 'none', display: 'inline-block', fontSize: 13 }}>
                ✦ My Linktr.ee
              </a>
              <br/>
              <a href={SUBSTACK_URL} target="_blank" rel="noopener noreferrer" style={{ ...navBtn(false, C.PRIMARY), textDecoration: 'none', display: 'inline-block', fontSize: 13 }}>
                ✦ Read my fiction on Substack
              </a>
              <p style={{ color: C.TEXT_FAINT, fontSize: 11, marginTop: 12 }}>
                v{APP_VERSION} · © 2026 Kummer Wolfe · Free for personal, commercial, and creative use · CC BY 4.0<br/>
                <a href={LIVE_URL} style={{ color: C.TEXT_FAINT }}>armillary-star-gen.pages.dev</a>
              </p>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
