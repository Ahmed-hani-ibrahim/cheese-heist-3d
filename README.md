# Cheese Heist

A stylized, moonlit 3D stealth game built with React, strict TypeScript, Three.js via React Three Fiber, and procedural Web Audio. Play as a clever mouse sneaking through three progressively harder rooms to steal every wedge of cheese and escape back into your mouse hole without getting caught by the prowling cat.

Everything runs entirely in the browser with no backend, API keys, external assets, or tracking.

## Features

- **Three Handcrafted 3D Levels**
  1. **Midnight Kitchen** — Checkerboard slate tile floor, dining table, kitchen island, stove, fridge, 5 cheese wedges, and 4 mousetraps.
  2. **Spice Pantry** — Terracotta tile floor, tall spice racks, flour sacks, baker's tables, 7 cheese wedges, and 7 mousetraps.
  3. **Old Cellar** — Cobblestone vault, oak wine barrels, wine racks, tasting trestle table, 9 cheese wedges, and 10 mousetraps.
- **Stealth Cat AI**
  - State machine with **Patrol**, **Suspicious**, **Chase**, and **Search** behaviors.
  - Real-time ray-clipped **vision cone** occluded by walls and solid furniture.
  - **Hearing** reacts to loud sprinting footsteps even around corners.
  - Clear overhead 3D markers (`?` / `!`), eye-glow transitions, and color-blind-safe HUD labels.
- **Hiding, Jumping & Stamina**
  - Slip underneath elevated tables and benches to hide from the cat.
  - Sprint with limited stamina and a delayed drain gauge.
  - Jump over armed wooden mousetraps with coyote time and jump buffering.
- **Procedural Art & Audio**
  - Multi-part low-poly 3D models created in code (including extruded Swiss cheese wedges with carved holes, animated mouse & cat rigs, hinged spring traps, and glowing arched mouse hole).
  - Procedural `CanvasTexture` surfaces (floor tiles, wood grain, brick/plaster walls, moonlit windows, soft contact shadows).
  - Web Audio API sound effects and nocturnal stealth background music with independent Music and SFX volume sliders.
- **Quality & Accessibility**
  - Low / Medium / High graphics presets, capped pixel ratio, instanced dust/particles/trim, and clean GPU resource disposal between levels.
  - Third-person follow camera with wall and furniture pull-in collision prevention.
  - `localStorage` persistence with full validation and fallback recovery for missing or corrupted save data.
  - Auto-pause when the browser tab loses focus.
  - Friendly WebGL unavailable and graphics context-lost fallback screens.
  - Keyboard-friendly menus, visible focus outlines, reduce-motion option, and non-color-only alerts.
  - Responsive touch joystick and Sprint/Jump buttons for mobile portrait and landscape.

## Controls

| Action | Desktop | Mobile |
| --- | --- | --- |
| Move | `WASD` or Arrow keys | Left thumb joystick |
| Sprint | Hold `Shift` | Hold **Sprint** button |
| Jump | `Space` | Tap **Jump** button |
| Pause / Resume | `Esc` or `P` | Pause button (top-right) |
| Mute / Unmute | `M` | Mute button (top-right) |

## Star Ratings

Each level awards 1–3 stars on completion:

- **1 Star** — Collect all cheese and escape through the mouse hole.
- **2 Stars** — Beat the level's 2-star par time and get spotted at most twice.
- **3 Stars** — Beat the level's 3-star par time without being spotted.

## Project Structure

```
src/
  game/
    types.ts        # Strict TypeScript domain models
    config.ts       # Gameplay tuning constants & graphics presets
    levels.ts       # Midnight Kitchen, Spice Pantry, Old Cellar layouts
    collision.ts    # AABB/circle sliding, hiding check, LoS & camera pull-in
    catAI.ts        # Cat vision cone, hearing, and state machine
    scoring.ts      # 1–3 star calculation and time formatting
    storage.ts      # Resilient localStorage persistence
    engine.ts       # Decoupled headless simulation loop
    game.test.ts    # node:test unit tests
  render/
    webgl.ts        # WebGL & software renderer detection
    textures.ts     # Procedural CanvasTexture generators
    models.ts       # Multi-part procedural 3D models
    audio.ts        # Procedural Web Audio music & SFX engine
    GameCanvas.tsx  # React Three Fiber scene host & camera controller
  components/
    Icons.tsx       # Inline SVG icons & title lockup
    Hud.tsx         # Gameplay HUD
    TouchControls.tsx
    Overlays.tsx    # Menus, modals, and WebGL error fallback
  App.tsx           # State shell, input hub, persistence, and lifecycle
```

## Development & Testing

```bash
npm install
npm run dev      # Start dev server on port 3000
npm test         # Run unit tests (cat AI, scoring, saving, collision)
npm run lint     # Strict TypeScript type-check (tsc --noEmit)
npm run build    # Production Vite build
```

## Notes

- Supports `?autostart=1` query parameter to skip directly from loading into the active level.
- Graphics settings automatically adapt pixel ratio and shadows for mid-range phones and software WebGL environments.
