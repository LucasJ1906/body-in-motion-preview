# Design Spec — feel-good body-literacy app (v1)

Date: 2026-11-26
Decisions locked (see ux-redesign-plan.md §10): **realistic muscle meshes** (Z-Anatomy/BP3D-derived, CC BY-SA) · **hand-keyed clips for v1**, mocap-retarget-ready format · **phone + TV both first-class, easy streaming to TV** · **FR + EN from day one**.
Scope: feel-good movement education. No diagnosis, no condition names, no clinical claims. Disclaimer: "if something hurts, stop and consult a professional".

---

## 1. Core loop

```
home → explore ⇄ watch ⇄ do → feel → progress
         ▲___________________________|
routines feed watch/do directly
```

**See → Do → Feel**: watch (avatar demo + live activation heat map) → do (camera practice) → feel (tap where you felt it; felt-vs-predicted overlay).

## 2. Design tokens

| Token | Phone | TV (10-foot) | Notes |
|---|---|---|---|
| `--ui-scale` | 1 | 1.8 | multiplies a base `font-size: calc(14px * var(--ui-scale))`; all sizes in rem |
| Body font | Inter | Inter | already loaded |
| Display font | Space Grotesk | Space Grotesk | headings, numbers |
| Touch target | ≥ 44 px | ≥ 64 px | `.btn` min-height in rem × scale |
| Colors | keep existing palette (`--bg/--panel/--accent/...` from index.html, light + dark) | same | accent `#0c6f7d` / dark `#4fc3d1` |
| Chain colors | posterior `#3b82f6` (blue), anterior `#f97316` (orange), lateral `#22c55e` (green), spiral `#a855f7` (purple), arm `#eab308` (yellow), deep core `#ef4444` (red) | same | used for muscle glow + chain tags + legend |
| Heat map | per-muscle emissive = chainColor × activation(0..1), animated per frame | same | legend gradient bar always visible in watch |
| Radius | 10px panels, 999px chips | × scale | keep |
| Motion | 150–250 ms ease-out; respects `prefers-reduced-motion` | same | |

Layout: **single-column step layout on all sizes**; on desktop/TV the 3D stage sits left (min 55vw) and the step card right; on phone the stage is a pinned top sheet (~32vh) above the card. No more 3-column filter grid — filters become a bottom sheet / "layers" popover.

## 3. Screens (step = full-viewport section, router-driven)

### 3.1 `home`
- Header: app name (FR "Atlas du corps en mouvement" / EN "Body in Motion Atlas"), language toggle FR|EN, TV-mode toggle, cast button.
- Goal chips (one per row on TV): Mobility · Strength · Posture · Relax · Explore.
- Level segmented: Beginner / Comfortable / Athletic.
- "Continue" (last session) + streak/minutes this week (localStorage).
- On TV: same, scaled; every element remote-focusable.

### 3.2 `explore`
- 3D body (lazy-loaded `body3d.js` + `muscles3d.js`; 2D SVG fallback with layer toggle).
- Tap structure → bottom card: name (localized), layer tag, **chain tag (colored)**, one-line "what it does" + "you feel it when…" (localized strings from muscle data), FMA link.
- Side list (desktop/TV) / sheet (phone): **Chains** — tap a chain → its muscles glow in chain color (static). Search box (autocomplete, localized names).
- Layer toggles: skin/muscle/bone/… as a popover (not a permanent column).

### 3.3 `watch` (See)
- Avatar centered, performs the movement clip in a loop.
- **Live heat map** on muscles (emissive by activation curve), chain-color mode or single-hue mode toggle; legend gradient bottom.
- Phase caption ("posterior chain fires") synced to clip phases.
- Controls (big, remote-friendly): play/pause, 0.5× slow-mo, loop, camera orbit presets (front/side/3-4), chain-only view.
- Card: movement name, dose (reps/sets/hold), difficulty, target chains (colored chips), 1–3 cue lines.
- Primary action: **"Now you try" → `do`**.

### 3.4 `do` (Do)
- Phone: camera (MediaPipe pose, on-device) with skeleton overlay; mirrored avatar showing predicted heat map; rep counter; 1–2 live cues; symmetry indicator. Fallback: self-timed mode with big timer.
- TV: follow-along mode — big avatar demo + rep counter driven by the phone via QR pairing, or manual "+1 rep" remote button.
- End of set → **`feel`**.

### 3.5 `feel` (Feel)
- "Where did you feel it?" — tap on body (2D map for reliability or 3D), multi-select muscles/regions.
- Overlay: felt (user taps, white outline) vs predicted (heat map from clip average): match = chain color bright, missed = dim, unexpected = neutral grey. One-line insight (localized template).
- Save to journal (localStorage). Buttons: "Again" (→do), "Next movement" (→watch), "Done" (→progress).

### 3.6 `progress`
- Minutes this week, movements practiced, chains explored, body-awareness score (felt-vs-predicted match rate, game-framed, non-clinical). Simple bars, no charts lib.

### 3.7 `routines`
- 3 curated sets per goal (5–10 min). Cards → starts watch/do loop for each movement in sequence.

## 4. Components

- `.btn` (primary/secondary/ghost, big), `.chip`, `.seg` (segmented), `.card`, `.sheet` (bottom sheet phone), `.legend` (heat gradient), `.rep-counter`, `.focus-ring` (TV), `.toast`.
- Router: `data-step` sections, `location.hash` deep links, Back = browser back. Arrow-key spatial focus navigation when `body.tv` or `pointer:coarse`.
- i18n: `i18n.js` — `t(key)` with `LOCALE` (fr/en), `?lang=` + localStorage; all UI strings + muscle/exercise names keyed; fallback EN.

## 5. Data model (new files)

| File | Shape |
|---|---|
| `muscles3d.js` | `window.BODY3D_MUSCLES={q,h,meshes:[{n,f,l:'muscle',r,v,i,w}]}` — same quantized format as `body3d.js`, from Z-Anatomy MuscularSystem100.fbx (CC BY-SA 4.0, attribution kept), simplified+quantized by the existing `build_body3d.py` pipeline; region from centroid (existing `region()`) |
| `muscles.js` | per-muscle metadata: `{fma, en, fr, chain, group, does, feelWhen}` — names/FR from Z-Anatomy `Translations0.txt` + `Collections - Muscles.csv`; `does`/`feelWhen` authored (short, ≤ 12 words) |
| `chains.js` | `[{id, color, en, fr, muscles:[fma|name]}]` — 6 chains (posterior/anterior/lateral/spiral/arm/deep core) |
| `exercises.js` | `[{id, en, fr, chains:[], dose:{reps|hold,sets}, level, clip:'clips/x.json', cues:{en,fr}, activation:'clips/x.act.json', source}]` |
| `clips/*.json` | keyframed rig animation: `{fps, duration, tracks:{bone:{t:[time], q:[quat]}}}` — hand-keyed v1, mocap-retargetable later |
| `clips/*.act.json` | per clip: `{muscleFma:[[t,activation]...]}` — from published EMG (%MVC) tables, each exercise carries `source` citation |

## 6. 3D rendering

- three.js r128 (already used). Load `body3d.js` (skin/bones/organs) + `muscles3d.js` (muscles) as separate lazy chunks.
- Rig (`rig.js`): ~20-bone skeleton fitted from BP3D bone-mesh centroids/ends; BP3D bone meshes + muscle meshes attached to nearest rig bone; skin stays translucent shell (opacity .3) → muscles glow inside.
- Watch mode: play clip on rig; per frame set each muscle mesh `material.emissive = chainColor * activation(t)` (per-mesh; per-vertex gradient later).
- Picking: raycast on tap (3D) / elementsFromPoint (2D), as today.
- Performance: `renderer.setPixelRatio(min(2,dpr))` (exists), muscles only in 3D mode, 2D SVG fallback on low-end (`deviceMemory` < 4 or saveData).

## 7. TV & casting

- TV mode: `body.tv` class (toggle + auto when `pointer:coarse` & wide) → `--ui-scale:1.8`, spatial arrow-key navigation, all actions on `<button>`s.
- Streaming to TV: **WebCast via Presentation API** (`navigator.presentation`) for Chrome/Edge on Chromecast/Android TV + a "cast" button; fallback: QR code "open this URL on your TV" (same static app, installable PWA). AirPlay note: Safari can't present arbitrary pages — document Chromecast/Android TV/Smart TV browser as v1 targets.
- PWA: `manifest.webmanifest` + service worker for install on TV/home screen.

## 8. Camera (do)

- MediaPipe Pose Landmarker (WASM) via CDN, video stays on-device. Retarget landmarks → rig → mirrored avatar; rep counting via joint-angle thresholds per exercise; hold timing; L/R symmetry; cues from `exercises.js`. Graceful fallback to self-timed if tracking < 85% (go-no-go risk #3).

## 9. File plan

- Modify: `index.html` (step sections + tokens + viewport fix), `bundle.js` (inline new files).
- New: `app.js` (router/nav/i18n glue), `i18n.js`, `muscles3d.js` (generated), `muscles.js`, `chains.js`, `exercises.js`, `rig.js`, `clip.js` (player), `heatmap.js` (colormap), `pose.js`, `cast.js`, `clips/*.json`, `tools/fetch_za.py` + `tools/extract_fbx.mjs` (data pipeline), `manifest.webmanifest`, `sw.js`.
- Demote: `kb*.js`, `onto.js`, `hpo.js` → optional "learn more" reference page.

## 10. Acceptance for v1 design — status (2026-11-26)

- ✅ Phone 360px: full loop home→explore→watch→do→feel→progress with ≥44px targets (verified via headless-Chrome screenshots `tools/shot-phone.png`)
- ✅ TV mode: `--ui-scale:1.8`, arrow-key spatial nav, cast button (Presentation API); PWA manifest + `sw.js` offline shell + icon (`tools/shot-tv.png`)
- ✅ FR + EN UI and movements; 435/454 muscle names in FR
- ✅ Heat map animated in watch (chain-colored emissive, legend); feel overlay shows felt-vs-predicted insight
- ✅ No condition names, no clinical claims; disclaimer on home
- ✅ Camera: `pose.js` MediaPipe on-device, skeleton overlay on mirrored video, rep counting via joint-angle rules (`rules` per exercise), live mirror of the user's pose onto the 3D rig, manual fallback. Verified with fake-camera headless run (`tools/cam-do.png`); real-device accuracy test still pending (go-no-go spike: ≥85% trackable sessions)
- ✅ 5 movements: squat, hip hinge, cat-cow, arm raise, side bend (hand-keyed clips + cited activation curves)

Remaining: real mocap clips, per-vertex heat gradient, 2D fallback polish, real-device camera validation, more movements/chains.
