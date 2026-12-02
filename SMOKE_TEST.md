# Armillary — Smoke Test Checklist

Manual QA before deploy. Run locally with:

```bash
npm install
npm run dev
```

Open the app in your browser. Keep DevTools (F12) → **Console** open; there should be no red errors during these steps.

**Current target:** v1.12.0 (world and moon maps)

See [Phase 2 checks](#phase-2-checks-v130) below.

---

## Quick pass (~5 minutes)

Use before every deploy.

| # | Action | Expected |
|---|--------|----------|
| 1 | **⚡ Generate New** (Single star) | System loads; stars, worlds, neighborhood, comets appear |
| 2 | **↻ Redraw Free** | Unlocked cards change; no console errors |
| 3 | **Lock** one world → **↻ Redraw Free** | Locked world identical; others change |
| 4 | Switch to **Binary** → **↻ Apply & Redraw** | Two star cards; HZ bar shows combined range |
| 5 | Lock Star A → **↻** on Star B only | HZ bar updates; unlocked worlds may change; Star A unchanged |
| 6 | Lock world 3 → **↻** on world 5 only | World 3 unchanged; world 5 keeps the **same AU** |
| 7 | Neighborhood → click a **star** → explore | Neighbor system opens; **← Back** returns |
| 8 | Neighborhood → **Rogue Planet** → explore | No host star; body (if any) is **Ice Planet** with icon |
| 9 | **↓ Save System** → **ARCHIVE** → **RESTORE** | System comes back intact |
| 10 | **⬇ Export Text** | File downloads; valid world types in output |
| 11 | `npm run build` | Completes without errors |

---

## Thorough pass (~15 minutes)

Run after significant generator or UI changes (e.g. Phase 0, 1, 2 releases).

### A. Lock / redraw integrity

**Binary system**

1. Generate Binary.
2. Note **HZ bar** values (inner–outer AU).
3. Lock **Star A** and one **★ HABITABLE** world (if any).
4. **↻** redraw **Star B** only.

**Check:**

- Star A: same spectral class, luminosity, mass, age.
- Star B: new values.
- HZ bar: **changed** from step 2.
- Locked world: unchanged (type, AU, atmosphere, species).
- Unlocked worlds: may change; **orbital AU stays the same** per world.

**Single world redraw**

1. Note world 4’s **AU** (e.g. `1.42 AU`).
2. Lock world 2.
3. **↻** redraw world 4 only.

**Check:**

- World 4: same **AU**; other properties may change.
- World 2: untouched.

### B. Full redraw vs. single-card redraw

1. Lock neighborhood + one star + one world.
2. **↻ Redraw Free**.

**Check:**

- Locked pieces identical.
- Unlocked stars, worlds, and comets change.
- No duplicate or missing worlds.

### C. Star count change

1. Start with a Binary system (some cards locked optional).
2. Switch to **Triple** → **↻ Apply & Redraw**.

**Check:**

- Amber warning appears before apply.
- Third star appears.
- Locked star/world still present.
- **✕ Revert** restores star count without applying.

### D. Neighborhood

1. **Lock** neighborhood → redraw button hidden on neighborhood card.
2. Unlock → **↻ Redraw** → new neighbors.
3. Click **Nebula** or **Black Hole** → info panel opens/closes.
4. Explore a star, return, click same star again → **↺ Return** shows same explored system.

### E. Rogue planet

1. Find **Rogue Planet** in neighborhood (redraw neighborhood if needed).
2. Explore it.

**Check:**

- Overview shows **ROGUE PLANET**; no stars.
- If a world exists:
  - Type: **Ice Planet**
  - Icon visible (❄️)
  - **DETAILS** expands without errors
- Export text lists `Ice Planet`, not `Subsurface Ocean` as world type.

### F. Habitable worlds / species / ruins

1. Open **★ HABITABLE** world → **DETAILS** → **↻ Regen Species**.

**Check:**

- Species block updates or shows “No sapient life detected.”
- With 0 species, ruins may appear (~28% — try another habitable world if needed).

### G. Persistence

1. Rename the system (click **UNNAMED SYSTEM**).
2. Refresh the browser (F5).

**Check:**

- Same system loads from localStorage.
- Name preserved.

3. **↓ Save System** → refresh page → **ARCHIVE** → **RESTORE**.

**Check:**

- Restored system matches saved entry.

### H. Production build

```bash
npm run build
npm run preview
```

Open the preview URL. Repeat quick-pass steps **1, 4, 6, and 9**.

---

## Phase 0 regression watchlist

If any of these fail, the Phase 0 redraw fix may have regressed:

| Symptom | Likely problem |
|---------|----------------|
| Redraw Star B, HZ bar unchanged | Star redraw not recomputing combined HZ |
| Redraw world, AU jumps | World redraw not preserving orbit |
| Rogue world has no icon / odd type | Rogue generator not using `WORLD_TYPES` |
| Locked world changes on single-star redraw | Lock not respected in `redrawStar` |

---

## Sign-off

Ready to commit/push/deploy when all are true:

- [ ] Binary star redraw updates HZ; locks hold
- [ ] Single world redraw keeps same AU
- [ ] Rogue planet shows valid **Ice Planet**
- [ ] Archive + browser refresh persistence work
- [ ] `npm run build` succeeds
- [ ] No console errors during quick pass

---

## Phase 2 checks (v1.3.1)

| # | Action | Expected |
|---|--------|----------|
| P2-1 | **⚡ Generate New** (blank seed) | Overview shows new **SEED** row; boot/about show v1.12.0 |
| P2-2 | Enter seed `test-alpha` → **From seed** twice (same star count) | Same stars/worlds layout both times |
| P2-2b | **⚡ Generate New** twice (seed field empty or filled) | **Different** systems each time |
| P2-2c | **↻ Redraw Free** with nothing locked | System changes each click |
| P2-3 | Change star count → generate with same seed | **Different** system (seed + star count define roll) |
| P2-4 | **COPY LINK** → open in new tab/incognito | Same system loads from URL; seed visible |
| P2-5 | **⬇ Export JSON** → **⬆ Import JSON** (same or other browser) | Exact restore (name, worlds, locks, seed) |
| P2-6 | Import invalid file (e.g. `{}`) | Clear error message; current system unchanged |
| P2-7 | Save 2+ systems → **ARCHIVE** search by name / `G` / seed substring | Filters correctly; count shown |
| P2-8 | Phase 0 quick pass | Still passes |

**Seed note:** Same seed reproduces the **generation roll**, not edits, locks, or post-redraw state. Use JSON import for exact artifacts.

---

## v1.4 crush checks

| # | Action | Expected |
|---|--------|----------|
| C-1 | Unlock a non-belt world → **Crush** | Amber bar names that world, its AU, and says this cannot be undone. **✕ Cancel** leaves the world unchanged |
| C-2 | **Crush** on the bar | World becomes **Asteroid Belt** in the same AU. Header shows **DEBRIS ·** the former world's material. Atmosphere is N/A. Card is locked |
| C-3 | Open **DETAILS** | Note names the former type. If it had an atmosphere, the note says atmosphere lost. Moons, species, and ruins are gone |
| C-4 | Crush a world between two unlocked worlds | Each unlocked neighbor gains hazard **Debris from a disrupted neighbor**. A locked neighbor is unchanged |
| C-5 | **↻ Redraw Free** | The crushed belt is still there, same AU, still locked |
| C-6 | Unlock the belt → **↻ Redraw** on that card only | A new body appears at the **same AU** |
| C-7 | Rogue planet view | No **Crush** control |
| C-8 | Habitable world with species or moons → **Crush** | Bar adds "Species … are destroyed." (and moons, when present) before confirm |

---

## v1.5 eject checks

| # | Action | Expected |
|---|--------|----------|
| E-1 | **Eject** on a locked world | No **Eject** control |
| E-2 | **Eject** on an unlocked world → **✕ Cancel** | World stays. Warning names it, its AU, and says it becomes a rogue in the neighborhood and cannot be undone |
| E-3 | Confirm **Eject** | That world is gone. Every other world keeps its AU. Neighborhood gains an **Ejected** entry |
| E-4 | **→ Explore** the ejected entry | The rogue is that world: same type, gravity, and hydrosphere. Zone is Fringe. Not habitable. Note records the former AU. Species that needed sunlight are gone, and a **Loss of star** ruin names their civilization. A chemosynthetic species on an Ice Planet with a subsurface ocean, or on a Hycean world, is still listed and no ruin replaces it. Solar flare exposure, pulsar radiation, stellar perturbation, and tidal stress are gone, unless tidal stress belongs to a double planet. The note names each hazard that was removed |
| E-5 | **← Back** → **↻ Redraw Free**, then **↻ Redraw** on the neighborhood | The ejected entry is still there. Explore still opens that body |
| E-6 | **⚡ Generate New** | Ejected list is gone |
| E-7 | Export text | An **EJECTED** section names the body |
| E-8 | Rogue planet view | No **Eject** control and no **Redraw Free** |
| E-9 | Unlocked **Asteroid Belt** | **Destroy** is offered. **Eject** is not |
| E-10 | **Destroy** → confirm | The belt is gone. Other worlds keep their AU. No **Ejected** entry is added |
| E-11 | Locked belt | No **Destroy** control |

---

## v1.6 insert checks

| # | Action | Expected |
|---|--------|----------|
| I-1 | **+ Insert** between two worlds → **✕ Cancel** | No new world. The bar names the AU and says the body is locked and other orbits stay put |
| I-2 | Confirm **Insert** | A new locked world appears at that AU. Every other world keeps its AU |
| I-3 | **↻ Redraw Free** | The inserted world is still there, same AU, still locked |
| I-4 | Unlock it → **↻ Redraw** on that card only | A new body appears at the **same AU** |
| I-5 | Rogue planet view | No **+ Insert** control |

---

## v1.10 Sol, names, shell

| # | Action | Expected |
|---|--------|----------|
| S-1 | **Generate Sol** | The system is named SOL. Earth is locked and habitable. The neighborhood lists Proxima Centauri, Sirius, and Tau Ceti |
| S-2 | **Add Names** on that system | The names already on the cards stay |
| S-3 | **Generate New**, then **Add Names** | Empty star, world, moon, comet, and species fields fill. A name you typed first stays |
| S-4 | A system whose overview mentions a Dyson sphere or an abandoned shell | The orrery shows a labeled ring around the star. World cards say NO STARLIGHT |

## v1.11 Kuiper, names, zones

| # | Action | Expected |
|---|--------|----------|
| Z-1 | Open a system | The orrery has no habitable band until **HABITABLE** is pressed. Pressing it again clears the band |
| Z-2 | **INNER**, **OUTER**, or **FRINGE** | That band lights in its own color. The matching world cards carry that color on the left edge |
| Z-3 | Hover a comet, or the Kuiper belt | The name shows. It is gone when the pointer leaves |

## v1.12 notes page

| # | Action | Expected |
|---|--------|----------|
| U-1 | First visit this version, after boot | Nothing covers the system. The header has **WHAT'S NEW** with a gold mark |
| U-2 | **WHAT'S NEW** | A page names **v1.12.0** and Map, Ground, and Sheet. The page ends with the Ko-fi line and the Kummer Wolfe links |
| U-3 | **SYSTEM**, then reload | The gold mark stays off |

## v1.12 world maps

| # | Action | Expected |
|---|--------|----------|
| M-1 | Select a terrestrial world | **MAP** appears beside **MOONS** |
| M-2 | **MAP**, then **SYSTEM** | The plate becomes a sheet of that world. **SYSTEM** returns to the chart |
| M-3 | Open a gas giant's moons, select a solid moon, then **MAP** | The sheet is that moon. **SYSTEM** returns to the giant and its moons |
| M-4 | A hycean world with a global ocean | The sheet is open ocean. A lock does not freeze it into an ice eye |

---

## Phase 1 checks (v1.2.0)

Run after Phase 1 release (generation coherence).

| # | Action | Expected |
|---|--------|----------|
| P1-1 | Generate several systems; compare **T** on inner vs. outer worlds | Farther worlds (higher AU) tend to be **colder** at similar types |
| P1-2 | **↻ Redraw** primary star repeatedly until **NS** (rare) or use a saved NS system | Innermost body is often **Pulsar Planet** (~65%); export shows `★ PULSAR ORBIT` |
| P1-3 | Habitable **Ocean Planet** → regen species several times | Chemoreception / carbon-based appear more often than on random desert worlds |
| P1-4 | Star card: mass and luminosity feel paired | Extreme mismatches (e.g. tiny mass, huge L) should be rare |
| P1-5 | Phase 0 quick pass still passes | Locks, redraw, rogue planet, archive |

**NS tip:** Neutron stars are rare in random generation. Redraw an unlocked primary, or explore until you see NS in the neighborhood and match it.

---

## Deploy note

**Smoke test** verifies the build locally. **Ship to live** (e.g. Cloudflare Pages) is typically:

1. Pass this checklist
2. `git commit` + `git push`
3. Hosting rebuilds from the repo

Adjust if your deploy pipeline differs.
