# UX Redesign Plan v2 — feel-good body-literacy app

Date: 2026-11-22
Status: proposal, ready for prioritization
Supersedes the flow in v1 of this doc. The audit findings (section 1) still stand.

## 0. Reorientation: this is not a health app

New product framing: a **feel-good movement app**. The user explores their body, **sees muscle chains light up** while a movement is demonstrated on the 3D body, then **practices the movement themselves with camera feedback and feels where it works** — building self-understanding of their own body (interoception), not a diagnosis.

Consequences, all positive:

- **The regulatory problem disappears.** v1's biggest risk (go-no-go.md §2: ranking conditions = diagnostic software under MDR Rule 11) goes away entirely. No triage gate, no red-flag questionnaire, no "causes" list, no clinician-signed clinical fact graph. A generic disclaimer ("if something hurts, stop and see a professional") is enough. The 148-condition KB, `onto.js`, `hpo.js` move out of the main flow (keep as an optional "learn more" anatomy reference).
- **Questions nearly disappear.** Instead of long questionnaires, the app asks only: *what do you want to work on today* (goal chips), *your level* (3 options), and after each set: *where did you feel it?* — a tap-on-the-body map. All short by design.
- **The core loop becomes See → Do → Feel:**
  1. **See** — pick a movement or a muscle chain; the 3D avatar performs it and the involved muscles light up with a **color-coded activation map** (per-chain color + intensity), in sync with the movement phases.
  2. **Do** — the user practices with the camera (on-device pose tracking); live cues + rep counting; on TV, follow-along mode at 10-foot scale.
  3. **Feel** — after the set, the user taps on their own body where they felt the work; the app overlays *felt map* vs. *predicted activation map* ("you felt your calves — the demo showed gastrocnemius + soleus firing — match!"). That comparison **is** the self-understanding moment, and it's measurable.

---

## 1. Audit of what exists (still valid from v1)

| Asset | State | Implication |
|---|---|---|
| `index.html` | No `<!doctype>`/`<meta viewport>` (line 1) — only the bundled `anatomy-pain-atlas.html` gets one. Root cause of "can't see on smartphone" | Fix first (Phase 0) |
| Layout | 3-column grid (line 27); stacks filters-first on mobile (line 76); body SVG capped at 70vh, tiny untappable structures; sticky stage disabled on mobile | Redesign as step-based single-column flow with persistent body anchor |
| 2D SVG body | ~130 hand-authored shapes, 8 layers, **~30 hand-drawn muscles with names/regions** | Good source data for the muscle library (names, regions, shapes) |
| 3D model `body3d.js` | 1253 BodyParts3D meshes (CC BY-SA): 201 bones, 1 skin, 619 vessels, 314 organs, 48 ligaments — but **only 69 "muscle" meshes, and the major movers (deltoid, biceps, glutes, quads, hamstrings, lats, traps, erector spinae, abs, calves…) are NOT in the `partof` subset** (verified: 1258 OBJ files, only 6 entries contain "muscle", and those are cardiac papillary muscles + uvula) | **The activation heat map cannot be shown on today's 3D model — a muscle layer must be added** (section 4) |
| Bones in 3D | 201 bone meshes with FMA ids and positions | Enough to fit a simple rig (joint positions from bone centroids/ends) and attach bones to it for animation |
| `kb1/2/3.js`, `onto.js`, `hpo.js` | 148 conditions + ontology/HPO links | Not needed for the feel-good flow; demote to optional reference |
| TV | No 10-foot UI, no remote navigation, fixed 12–14px type | Phase 4 |
| Camera/pose | Nothing yet | Phase 3 (MediaPipe, on-device) |

---

## 2. Design principles

1. **See → Do → Feel on every screen.** The 3D body is always present and always the anchor; each screen is one of the three verbs.
2. **The color map is the language.** Every muscle has a chain color; activation = brightness/saturation of that color on the muscle, animated with the movement. One legend, always visible: "brighter = working harder". No numbers on the body (numbers optional in a details popover).
3. **One thing per screen.** One movement, one question, one button set. Big targets (≥44 px phone, ≥64 px TV).
4. **Short by default.** No long questions anywhere: goals, level, and "where did you feel it" are chips/taps. Anything longer lives behind an info icon.
5. **Three distances, one codebase.** Phone (2 ft, touch, camera), desktop, TV (10 ft, remote/D-pad, follow-along). Driven by viewport + `pointer:coarse` + a "TV mode" toggle; `--ui-scale` CSS factor.
6. **Camera is a bonus, never a blocker.** If tracking works: live form feedback. If not: self-timed practice + the Feel step still works. Video never leaves the device.
7. **No medical claims.** Copy says "mobility", "feel", "awareness" — never "treats", "fixes", "diagnoses". This keeps us out of MDR territory (go-no-go Path B, minus the diagnostic parts).

---

## 3. Target flow (state machine)

```
home ──► explore (atlas: tap body / chain list) ──► watch (movement demo + live activation map)
  │                                                          │
  │◄──────────── feel (felt-map vs predicted map) ◄── do (camera practice) ◄─┘
  └─ routines (curated sets) ──► same watch/do/feel loop ──► progress (chains learned, minutes moved)
```

| Step | Screen | Content |
|---|---|---|
| `home` | Goal chips + continue | "Today: mobility / strength / posture / relax / explore", level (beginner/comfortable/athletic), streak/minutes. Big chips, one per row on TV. |
| `explore` | Fullscreen 3D body + layer toggles | Tap any structure → card: name (FR), chain membership (colored tag), "what it does", "when you feel it". Chain list view: tap a chain → all its muscles glow in the chain color on the body (static preview). Search by muscle name. |
| `watch` | Avatar performs the movement, looping | **Live activation heat map** on the avatar's muscles, synced to phases ("now the posterior chain fires" caption). Controls: play/pause, slow-mo (0.5×), loop, camera angle, "see chain only" toggle, muscle legend. This is the "see all muscle chains activated" screen. |
| `do` | Camera practice (phone) or follow-along (TV) | Countdown → reps with live pose feedback (skeleton overlay, 1–2 cues per rep, rep counter, symmetry). Predicted activation map can be overlaid on the mirrored user avatar. Fallback: self-timed mode. |
| `feel` | Tap-on-body map | "Where did you feel it?" — tap regions/muscles on the (2D or 3D) body; multi-select. Then show **felt vs predicted overlay**: matching muscles highlighted green-ish, missed ones in the chain color, unexpected ones in a neutral highlight. One-line insight: "You felt it in your lower back — the demo showed erector spinae working. Nice connection." Journal entry saved. |
| `progress` | Simple dashboard | Minutes moved, movements practiced, chains explored, felt-vs-predicted match rate over time ("your body awareness score" — framed as a game, not a clinical metric). |

Multi-region selection from v1 is dropped; instead the Feel step collects felt locations per session.

---

## 4. The 3D muscle layer + activation color map (the technical core)

**Problem:** the BP3D `partof` subset has almost no skeletal muscles (section 1). **Solution: author a muscle layer on top of the existing skeleton.**

1. **Muscle library (`muscles.js`)**: ~40 major muscle groups (bilateral), each defined by origin/insertion + path points (standard kinesiology references), rendered as a tube (`TubeGeometry` along a Catmull-Rom curve) — lightweight and good-looking. Each entry: `{ name, nameFr, fma, side, chain, path: [p1..pn], radius }`. Names/FMA ids line up with the 2D SVG muscle list and FMA, so Explore stays consistent across 2D/3D.
2. **Rig (`rig.js`)**: a simple ~20-bone skeleton fitted to the BP3D model (joint positions estimated from bone-mesh centroids; model height known: `BODY3D.h`). BP3D bone meshes are attached to rig bones, so the skeleton moves when the rig animates. Skin stays as a translucent shell (current 0.3 opacity — perfect for a "see-through" look where muscles glow inside).
3. **Movement clips (`clips/*.json`)**: per exercise, keyframed joint rotations at ~30 fps (hand-keyed or retargeted from mocap — per go-no-go: captured/keyframed, not AI-generated video). Played on the rig; bones and muscle tubes follow (muscles re-attached per bone transform; for v1 a rigid per-primary-bone attachment is enough, stretch later if it looks off).
4. **Activation curves**: per clip, per muscle: `activation(t)` 0..1 — from published EMG (%MVC) tables for that exercise, normalized and smoothed, **each curve carrying its source citation** (open-access EMG studies / review tables). Stored alongside the clip.
5. **Rendering the heat map**: per muscle tube, each frame set `material.emissive` = chainColor × activation(t), `material.color` lerped toward the emissive color — muscles literally glow brighter as they "work". Chain view: color by chain; muscle view: single hue (e.g. red) with intensity. Legend: gradient bar "resting → fully working". Per-vertex gradient within a muscle is possible later (vertex colors along the tube); per-mesh is enough at BP3D-part granularity.
6. **Feel overlay**: the same colormap reused in the Feel step — predicted map (from the clip's average activation per muscle) vs. user's tapped felt locations → match/missed/unexpected highlights.

**Performance:** 40 tubes + 1253 meshes is fine on mid-range phones; tubes rebuilt only when the rig pose changes beyond a threshold (or use skinned tubes later). Lazy-load `body3d.js` (5.5 MB) only when the 3D body is shown; 2D remains the fallback.

---

## 5. Muscle chains (functional lines)

Define our own functional chains (standard kinesiology; avoid trademarked "Anatomy Trains" branding), each with a color and its member muscles mapped to the muscle library:

- **Posterior chain** (blue): plantar fascia → gastrocnemius/soleus → hamstrings → glutes → erector spinae → epicranial fascia
- **Anterior chain** (orange): tibialis anterior → quadriceps → rectus abdominis → pectoralis → SCM/face
- **Lateral chain** (green): peroneals → IT band/TFL → gluteus medius → obliques → intercostals → neck
- **Spiral chain** (purple): wraps trunk — obliques, serratus, rhomboids, contralateral glutes
- **Arm lines** (yellow/teal): shoulder→hand flexors and extensors
- **Deep front core** (red): psoas, diaphragm, pelvic floor, deep neck flexors

Chain membership is content data (`chains.js`) — editable without touching code.

---

## 6. Responsive: phone + TV (kept from v1, now serving See→Do→Feel)

- **Phase 0 fixes**: viewport/doctype meta in `index.html`; mobile-first single column with the body pinned on top (~30vh) during Do/Feel; ≥44 px targets; coarse region picking on mobile 2D; lazy 3D.
- **TV / 10-foot**: `--ui-scale` ×1.6–2, big focus ring, D-pad/arrow-key spatial navigation, simplified chrome. The **Watch and Do steps are the TV stars**: big avatar to follow along, rep counter huge, remote-only control. Phone shows the QR to pair for camera mode, or the user does camera sessions on the phone while the TV shows the plan.
- **PWA** manifest + service worker; Capacitor wrap later for stores.

---

## 7. Phased plan

### Phase 0 — Phone-usable skeleton (days)
- [ ] Viewport/doctype/charset meta; mobile-first step layout; body pinned top on mobile; big targets; lazy-load `body3d.js`.
- [ ] Strip the diagnostic form from the main flow (KB/onto/hpo demoted to optional reference); new `home` with goal chips.
- **Acceptance**: opens correctly at 360 px; 3 steps (home/explore/watch placeholder) navigable.

### Phase 1 — Muscle layer + rig + Explore (weeks)
- [ ] `muscles.js` (~40 muscles, FMA ids, chains), `chains.js`, `rig.js` fitted to BP3D bones; bones attached to rig; translucent skin.
- [ ] Explore mode: tap muscle/bone/region → info card with chain tag; chain list → static chain glow; 2D/3D toggle reusing the SVG data.
- [ ] One demo clip (e.g. squat or cat-cow) with hand-keyed rig animation + activation curves + heat map in Watch mode.
- **Acceptance**: avatar performs the clip smoothly; muscles glow in chain color, intensity follows the curve; tap any muscle → correct chain tag.

### Phase 2 — Watch mode + movement library (weeks)
- [ ] 10–15 movements across the chains (mobility + strength + relax), each: clip, activation curves **with citations**, 1–3 cue lines, dose, difficulty, contraindication-free (feel-good scope: generic "stop if pain" disclaimer).
- [ ] Watch UI: play/pause/slow-mo/loop, angle, chain-only toggle, legend, phase captions.
- [ ] Routines: 3 curated 5–10 min sets per goal.
- **Acceptance**: every movement has clip + cited activation + cues; Watch loop is smooth on a mid-range phone.

### Phase 3 — Do (camera) + Feel (weeks)
- [ ] `pose.js`: MediaPipe on-device; retarget to rig; rep counting, hold timing, symmetry, 1–2 form cues; mirrored user avatar with predicted-map overlay; self-timed fallback.
- [ ] Feel step: tap-on-body felt map; felt-vs-predicted overlay with one-line insight; local journal + progress dashboard (minutes, movements, chains, match rate).
- [ ] 20-person home test: ≥85 % trackable sessions (go-no-go risk #3), angle error reported before any ROM number is shown.
- **Acceptance**: full See→Do→Feel loop works end-to-end; fallback engages gracefully.

### Phase 4 — TV follow-along + packaging (weeks)
- [ ] 10-foot UI, remote/D-pad navigation, TV-mode toggle; QR pairing phone↔TV for camera sessions; PWA + Capacitor wrap.
- **Acceptance**: a full Watch→Do session runs on a TV with a remote only.

---

## 8. File-by-file change map

| File | Changes |
|---|---|
| `index.html` | Add doctype/meta viewport; replace the 4-box diagnostic form with step sections (`home`, `explore`, `watch`, `do`, `feel`, `progress`); new CSS: step layout, phone/TV breakpoints, `--ui-scale`, focus ring, heat legend |
| `app.js` (new) | Step router + state; keyboard/D-pad spatial nav; TV toggle; QR pairing |
| `muscles.js`, `chains.js` (new) | Muscle library (paths, FMA, chains), chain definitions with colors |
| `rig.js`, `clips/` (new) | Skeleton fitted to BP3D, clip player, muscle/bone attachment |
| `activation.js` (new) | Per-clip activation curves (cited), colormap renderer, felt-vs-predicted overlay logic |
| `exercises.js` (new) | Movement library: clip ref, dose, cues, difficulty, chain focus |
| `pose.js` (new) | MediaPipe wrapper, rep/hold/symmetry checks, cues, fallback |
| `body3d.js` / `build_body3d.py` | Keep as-is (bones/skin/organs); optionally extend the OBJ extractor to pull the full BP3D muscle set if we later want real muscle meshes instead of tubes (Z-Anatomy glTF is the alternative source; both CC BY-SA — keep attribution) |
| `kb*.js`, `onto.js`, `hpo.js` | Removed from main flow; optional "learn more" reference |
| `bundle.js` | Inline new files; keep viewport meta prepend |

## 9. Metrics (feel-good, non-clinical)

- Engagement: sessions/week, minutes moved, D30 retention (go-no-go risk #4).
- Learning loop: felt-vs-predicted match rate per chain over time ("body awareness score", game-framed).
- Craft: % sessions with camera tracking ≥85 % (else fallback), Watch→Do completion rate, time-to-first-movement < 60 s.
- No clinical outcome claims anywhere.

## 10. Decisions (locked 2026-11-26) & build status

| Question | Decision | Status |
|---|---|---|
| Muscle meshes | **Realistic**: Z-Anatomy `MuscularSystem100.fbx` (CC BY-SA 4.0, BP3D-derived, same coordinate frame — verified aligned) merged into `body3d.js` v2 | ✅ done: 1741 meshes, **454 muscles**, via `tools/fbx/extract.mjs` + `tools/build_body3d2.py` |
| Clips | Hand-keyed v1 (`clips/*.json` via `tools/make_clip.mjs`), format is mocap-retarget-ready | ✅ 3 movements: squat, hinge, cat-cow |
| Phone + TV | Both first-class; cast button (Presentation API) + TV-mode toggle + PWA later | ✅ TV mode + remote nav done; PWA pending |
| Languages | FR + EN from day one; muscle FR names from Z-Anatomy `Translations0.txt` | ✅ `muscles.js` (435/454 FR names), `i18n.js` |

**Built so far (verified headless + headless-Chrome screenshots):** step router (home/explore/watch/do/feel/progress/routines), persistent 3D stage with rig fitted from bone anatomy (`tools/fit_rig.mjs` → `rig.json`, 20 bones), clip player with live chain-colored activation heat map, tap-picking with FR/EN muscle cards, feel step with felt-vs-predicted overlay, phone layout (sticky stage) and TV layout (scaled UI, arrow-key nav). Smoke test: `tools/fbx/smoke.mjs`, screenshots: `tools/fbx/shot.mjs`.

**Done since:** camera pose feedback (`pose.js`, MediaPipe on-device, rep rules, live rig mirror — fake-camera verified), PWA (`manifest.webmanifest`, `sw.js`, `icon.svg`), 5 movements. **Remaining:** real-device camera validation (≥85% trackable), mocap clips, per-vertex heat gradient, more movements/chains, 2D fallback polish.
