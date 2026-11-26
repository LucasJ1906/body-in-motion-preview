# Atlas du corps en mouvement · Body in Motion Atlas (preview)

Feel-good movement app: explore your 3D body, **watch muscle chains light up** during a movement
(activation heat map), then **practice with on-device camera feedback** and tap where you felt it.
Wellness/education only — **not medical advice**.

🇫🇷 / 🇬🇧 FR + EN built in.

## Live preview
- GitHub Pages: https://lucasj1906.github.io/body-in-motion-preview/ (index.html)
- Single-file build: open `body-in-motion.html` directly (all assets inlined)
- Instant raw preview: https://raw.githack.com/LucasJ1906/body-in-motion-preview/main/index.html

## Run locally
Any static server works: `python3 -m http.server` → http://localhost:8000/
(Camera needs HTTPS or localhost; use `?lang=en` for English.)

## What's inside
- `index.html` + `app.js` — step router: home → explore → watch (See) → do (camera practice) → feel (felt-vs-predicted map) → progress
- `body3d.js` — quantized 3D body: BodyParts3D (CC BY-SA 2.1 JP, DBCLS) + Z-Anatomy muscles (CC BY-SA 4.0), 1741 meshes / 454 muscles
- `rig.js` — 20-bone rig fitted from bone anatomy; `clips/*.json` — hand-keyed movement clips (mocap-retarget-ready)
- `chains.js` — 6 functional muscle chains (colors); `exercises.js` — 5 movements with cited indicative activation curves
- `muscles.js` — FR/EN muscle names (Z-Anatomy translations); `i18n.js` — UI strings
- `pose.js` — MediaPipe pose landmarker, on-device (video never leaves the phone); rep counting + live mirror onto the 3D rig
- `manifest.webmanifest` + `sw.js` + `icon.svg` — installable PWA (phone + TV), offline shell
- `docs/` — design spec, UX redesign plan, go/no-go analysis

## Licenses / credits
- BodyParts3D: © Database Center for Life Science, CC BY-SA 2.1 Japan
- Z-Anatomy (muscles, FR names): © LluisV, CC BY-SA 4.0
- Activation curves are indicative, from published EMG/kinesiology references (cited per exercise) — not medical measurements
