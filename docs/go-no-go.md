# Go / No-Go: reorienting body-diagnostic toward camera-guided mobility coaching

Date: 2026-11-22
Status: draft for decision. The verdict is conditional on the answers in section 9.

## 0. Verdict in one paragraph

**Conditional GO** on a narrower product: a mobility and prevention coach with on-device camera feedback, driven by a questionnaire that does **red-flag screening and profiling**, built only from cited sources. **NO-GO** on the product as described, because it combines "diagnosis of musculoskeletal issues" with "wellness, no medical-device regulation". Those two cannot coexist in the EU. **NO-GO** on the idea that public ontologies can generate the diagnostic questionnaire by themselves. A probe of the Monarch/HPO data shows they do not contain that knowledge for common MSK conditions. The camera part is technically the safest bet. The knowledge part and the regulatory framing are where the project fails or succeeds.

## 1. Starting point

This is a **greenfield** build. Existing code is not a constraint and is not reused. Pose tracking, the exercise engine, the knowledge graph, the content pipeline and the mobile app are all new work, and the cost estimates below assume that.

One earlier prototype is still useful as **evidence**. It linked 148 body-pain conditions to public ontologies (UBERON/FMA, MONDO) and pulled their HPO phenotypes from the Monarch API. Section 3 uses the results.

## 2. The central contradiction: "diagnostic" vs "wellness, no MDR"

EU MDR Annex VIII, Rule 11: *"Software intended to provide information which is used to take decisions with diagnosis or therapeutic purposes is classified as class IIa"*, or IIb if those decisions can cause serious harm. MDCG 2019-11 is the qualification guidance. Check whether a revision is in force before relying on it.

Three consequences:

1. **Intended purpose decides qualification, not method.** A questionnaire that outputs "you probably have patellofemoral pain syndrome" is diagnostic software. Sourcing the rules from an ontology instead of an LLM does not change that. The marketing vocabulary does not change it either if the screen shows a condition name.
2. **Keep the scope MSK-only.** A general body-pain checker drifts into emergency conditions: pericarditis, pneumothorax, aortic aneurysm, appendicitis, meningitis. A mobility app that ranks chest or abdominal pain against those conditions takes on liability with no business upside. Non-MSK pain should only hit the red-flag gate, which sends the user to a doctor.
3. **Pain-driven adaptation is also borderline.** Statements like "automatically excludes risky movements based on your pain" or "reduces pain" can read as therapeutic claims. The safe wording describes stiffness, comfort and mobility, and hands pain off to a clinician.

The project has two possible paths:

- **Path A: stay medical.** Class IIa needs an ISO 13485 QMS, IEC 62304 software lifecycle, ISO 14971 risk management, a clinical evaluation and a notified body. Expect 12 to 24 months and a budget of several hundred thousand euros at minimum. France has an early-reimbursement route for digital medical devices (PECAN). Verify the current conditions. This path suits a different company with funding, the kind Kaia and Sword are.
- **Path B: wellness (recommended).** The questionnaire never names a condition. It does three things:
  1. **Red-flag gate.** If a red flag is present (suspected fracture, cauda equina signs, infection or malignancy signs, inflammatory pattern, recent trauma, neurological deficit), stop and say "see a doctor". This is a safety feature. Routing to care is generally defensible and it lowers risk. Have a regulatory consultant confirm this point.
  2. **Profiling.** Target zone, irritability or comfort level, activity, sport, sitting time, past injuries, goals. These pick exercises and set the starting difficulty.
  3. **Contraindication filter.** Exclude exercises that conflict with the stated history.

  The 3D body and "where do you feel stiffness or discomfort" can stay, as **targeting**, not as diagnosis.

**Path B still keeps the spirit of "diagnostic":** the user picks a zone and answers an adaptive questionnaire. The output changes from "you have X" to "here is your profile, here is your plan, and here is when to see a professional".

## 3. Knowledge sourcing: "no AI knowledge, only ontologies" fails as stated

### What the ontology probe showed

- **Provenance lesson.** The probe's own symptom weights had no citations. A from-scratch build must store a citation on every rule from day one. Adding provenance later does not work.
- **HPO coverage.** Only 18 of the 148 conditions came back with HPO annotations. The 18 conditions with HPO data are cervical spondylosis, cluster headache, trigeminal neuralgia, meningitis, TMJ disorder, temporal arteritis, carpal tunnel, thyroiditis, pericarditis, pneumothorax, diverticulitis, rheumatoid arthritis, AAA rupture, appendicitis, gastritis, gout, peripheral neuropathy and hepatitis. Common MSK conditions have **zero** annotations: rotator cuff tendinopathy, patellofemoral pain, lumbar disc herniation and plantar fasciitis among them. HPO and Monarch were built for rare and genetic disease.
- **Match quality.** The data includes wrong matches. "Cervical spondylosis" pulls in *spina bifida occulta* and *spondylolysis*, because the MONDO match is the top search hit and the HPO list belongs to a broader entity.

### What ontologies give you and what they don't

| Source | Provides | Does not provide |
|---|---|---|
| UBERON / FMA | Anatomy IDs and hierarchy (part-of, region) | Anything clinical |
| MONDO / ICD-11 | Disease IDs and hierarchy | Symptom-to-disease weights |
| HPO + Monarch | Phenotype lists, sometimes frequencies | Coverage of common MSK, discriminative value |
| SNOMED CT | Rich clinical vocabulary (findings, body structures) | Probabilities. National licensing applies, so check France's terms |

**Ontologies supply vocabulary and structure. They do not supply diagnostic reasoning.** A questionnaire needs to know which answer separates condition A from condition B, and by how much. No ontology stores that.

### Where the knowledge actually lives

- **Clinical practice guidelines:** HAS (France), NICE (UK), KNGF (NL), JOSPT/APTA CPGs (US) for low back, neck, knee, shoulder, ankle, hip and heel. These give red flags, classification schemes and exercise recommendations.
- **Clinical decision rules:** Ottawa ankle and knee rules, and red-flag frameworks such as the IFOMPT cervical framework. These fit the red-flag gate well.
- **Validated questionnaires:** STarT Back and Örebro (risk stratification), plus PROMs such as KOOS, HOOS, ODI, NDI, QuickDASH and SPADI. PROMs measure **function and progress, not diagnosis**. Several of them have licensing terms, so check each one.
- **Systematic reviews with likelihood ratios.** Caveat: most published LRs are for **physical examination tests**, not self-reported answers. Self-report discriminates weakly between, for example, the subtypes of subacromial pain. Guidelines have themselves moved toward broad labels for that reason. This is one more argument for profiling over diagnosis.

### What "auto-generated questionnaire" can honestly mean

It is feasible, if built like this:

1. Build a **curated, cited fact graph**. Each edge is `(region, finding, category or flag, weight, source citation, reviewer)`. Ontology IDs (UBERON, SNOMED or HPO when present) serve as keys.
2. **Generate the questionnaire automatically from the graph** at runtime. Use question selection by expected information gain over the remaining profile categories, with red-flag questions forced first. "Auto-generated" means generated from the knowledge, not by a model.
3. Every rule shown to the user must trace back to a citation. Any rule without one does not ship.

**The real cost is curation, not code.** A physiotherapist, or better a physio plus a doctor reviewer, has to build and sign the graph. As an order of magnitude, 2 regions done properly (lower back and knee) is weeks of expert time. All 22 regions currently in the KB is months. Do not start with 22 regions.

## 4. Technical feasibility

| Piece | Feasibility | Notes |
|---|---|---|
| On-device 2D/3D pose (MediaPipe Pose Landmarker, Apple Vision, ML Kit) | **High** | Mature and free. Runs in the browser (WASM/WebGPU) and natively. Keeps video on the phone, which matches the GDPR argument |
| Rep counting, hold timing, left/right symmetry, gross alignment errors | **High** | Rule-based checks on joint angles and positions work well for simple exercises |
| Joint range of motion in degrees, phone only | **Medium / Low** | Monocular depth ambiguity. Accuracy depends on movement plane and camera placement, so a calibration and placement protocol is required. Show it as **relative progress** and never as clinical goniometry. Validate against a goniometer on your own exercises before claiming any number |
| Fine compensations (scapular dyskinesis, lumbar flexion vs hip hinge, knee valgus at low amplitude) | **Low to Medium** | Doable for a few exercises with careful tuning. Not generalisable cheaply |
| Real-time voice feedback | **High** | Native TTS or pre-recorded audio |
| "Simulated" exercise demonstrations | **Medium, costly** | Physics or keyframe simulation from scratch is costly. A cheaper route is to capture motion with your own pose pipeline or a mocap suit, retarget it to a rigged avatar, then highlight the target muscles using an open anatomy model such as BodyParts3D or Z-Anatomy |
| Adaptive plan from pre/post session ratings | **High** | Plain rules engine. Must not cross into therapeutic claims |

**The hidden cost is per-exercise authoring.** Each exercise needs a demonstration, a camera placement, pose-check rules, error messages, progressions and regressions, and contraindication tags. Budget a few days per exercise once the pipeline exists. A credible launch library is around 40 to 80 exercises.

**Licence check:** open anatomy models are usually share-alike (BodyParts3D is CC BY-SA 2.1 JP). Get advice on what share-alike means for meshes embedded in a commercial closed-source app, or budget for a commercial anatomy asset instead.

## 5. Market

- **Kaia Health was acquired by Sword Health in January 2026 for about $285M.** Hinge Health runs its own phone-camera motion tracking (TrueMotion). The camera-coaching MSK segment has **consolidated into large B2B and payer players with medical certification and clinical evidence**. Competing head-on with them in medical MSK is not realistic for a small team.
- **The B2C mobility apps (GOWOD, Pliability, Bend) mostly do not use the camera.** That gap is real but **not a moat**, because MediaPipe is free and any of them can add it within a quarter. A defensible edge would come from (a) content quality and the per-exercise pose rules, (b) a cited, safety-first questionnaire (trust), and (c) retention data that opens B2B2C.
- **French mutuelle "forfait prévention / sport".** The benefit exists, but names, ceilings and eligible expenses vary by contract. Reimbursement is on invoice, not automatic, and amounts are often small. Treat it as **a conversion argument, not a revenue driver**. Before relying on it, confirm with 3 to 5 mutuelles that an app subscription is an eligible expense.
- **Retention is the main business risk.** Consumer health apps usually lose most users within 30 days. The brief's own phase 1 goal, proving 30/60-day retention, is the right kill metric.

## 6. Ranked risks and kill criteria

| # | Risk | Kill or pivot criterion |
|---|---|---|
| 1 | Regulatory: product drifts into diagnosis or therapy claims | A regulatory consultant cannot sign off the Path B intended-purpose statement, so stop or switch to Path A with funding |
| 2 | Knowledge: no clinician available to curate and sign the fact graph | No physio or doctor partner within 6 weeks, so stop the questionnaire work and ship exercise coaching only |
| 3 | Camera tracking unreliable in real homes (light, framing, clothing, small rooms) | Under about 85% of sessions trackable end-to-end in a 20-person home test, so fall back to video-only plus self-report |
| 4 | Retention | Day-30 retention clearly below your target in the beta cohort (set the number before the test), so stop or reposition |
| 5 | Content cost (demonstrations plus pose rules per exercise) | Cost per exercise too high to reach about 40 exercises within budget |
| 6 | Differentiation erodes when competitors add camera features | Treat as a watch item. The moat must come from content, trust and retention |

## 7. Recommended scope if GO

- **In scope:** a body-map region picker for targeting; ontology IDs as keys in the knowledge graph.
- **Out of scope:** non-MSK conditions; condition-name outputs; any uncited rule; emergency or urgency ranking beyond the red-flag gate.
- **Build:**
  1. A cited fact graph for **2 regions** (lower back and knee: the largest prevalence and best guideline coverage).
  2. The red-flag gate.
  3. The adaptive profiling questionnaire generated from the graph.
  4. An on-device pose coach for about 10 to 15 exercises.
  5. A session feedback loop.
  6. A progress view (relative ROM, consistency).

## 8. Validation before committing the full build (about 6 to 8 weeks)

1. **Pose spike.** Use MediaPipe in a throwaway browser or native prototype. Build 5 exercises and test with 10 to 20 people at home. Measure trackable-session rate and angle error against a goniometer.
2. **Knowledge spike.** With a physio, build the lower-back graph: red flags, profile categories, roughly 30 cited edges. Generate the questionnaire from it and have the physio review the result.
3. **Regulatory spike.** A 1 to 2 day consultation on the Path B intended purpose and the wording of every screen.
4. **Demand spike.** Landing page plus waitlist, plus 3 to 5 mutuelle and HR conversations about eligibility and interest.

Then hold a final Go/No-Go on the measured results. The architecture and design document start after that.

## 9. Open questions that block the decision

1. The brief says an MVP with camera posture detection and movement simulation exists. Is there any of it to learn from, even if no code is reused, such as tracking-accuracy results or user feedback?
2. Is the intent **Path A** (a real diagnostic medical device, with budget for MDR) or **Path B** (wellness, with screening and profiling, never naming a condition)?
3. Do you have, or can you get, a physiotherapist or doctor partner to curate and sign the knowledge graph?
4. Who is the first target segment: desk workers with neck or back stiffness, or amateur runners and racket-sport players with knee and ankle issues? This decides which 2 regions come first.
5. Platform: PWA first (fastest to test; MediaPipe runs in the browser) or native from day one (React Native, Flutter or Swift; better camera performance and App Store presence)?
6. Team and budget: who builds, how many months of runway, and is outsourcing the exercise content an option?

## 10. Decisions taken (2026-11-22)

| Question | Decision | Consequence |
|---|---|---|
| Diagnostic intent | **Path B**: wellness. The questionnaire is a "helper" and never names a condition | Output is a mobility profile, an exercise plan and red-flag routing. The grey-zone rules are below |
| Clinician role | A clinician **signs**, but does not author | The knowledge graph is built by extraction from open sources. Every rule carries a verbatim quote and a citation. The clinician reviews and signs |
| Target | Workers aged 30+ | First knowledge regions: **lower back** and **neck/shoulder**. These carry the largest burden in desk and manual workers |
| Platform | Web technology | Web app with on-device MediaPipe, wrapped with Capacitor for the app stores. The pose spike must confirm performance on mid-range iPhone and Android devices |
| Content creation | AI-produced | AI may produce assets: avatar animation, voice, copy wording. Exercise **parameters** (dose, progressions, contraindications) are knowledge, so they must be cited and signed. Generic AI video generation gives wrong biomechanics. Prefer captured or keyframed motion retargeted to an avatar |
| Existing MVP | None | The validation spikes in section 8 are the first build |

### Grey-zone rules for the helper

- **Allowed:**
  - Red-flag questions that route the user to a doctor.
  - A functional profile, such as "sitting-sensitive, morning stiffness, low irritability".
  - An exercise plan, with exclusions based on the user's stated history.
  - A **summary for a professional**: the user's own answers in a structured form, with no interpretation, to show a physio or GP.
  - Generic education per body zone, such as "common causes of lower back discomfort". It is linked from the zone, never ranked from the user's answers.
- **Not allowed:**
  - A ranked or probable condition name built from the answers.
  - Any "you may have X".
  - Pain-reduction or treatment claims in the app, store listing or marketing.

### Open knowledge sources: findings

- **Wikidata** "symptoms and signs" (P780). For 8 common MSK conditions, only carpal tunnel syndrome had a link, and only one ("wrist pain"). Sciatica, plantar fasciitis, patellofemoral pain, knee OA, neck pain, rotator cuff tear and Achilles tendinitis had none.
- **HPO/Monarch:** no annotations for common MSK conditions (section 3).
- **PrimeKG / Hetionet:** they integrate many resources, but their disease–phenotype links mostly come from HPO or literature co-occurrence. That gives no discriminative weight. The MSK subset is not checked yet.
- **Physiopedia:** clinician-written MSK content, but commercial use or bulk extraction requires a licence from Physiopedia International SL.
- **Conclusion:** no open database provides ready-made, discriminative MSK finding-to-condition links. The realistic sources are open-access clinical guidelines (HAS, JOSPT CPGs), published red-flag frameworks, and validated questionnaires. Extract from them with mandatory quotes, then have a clinician sign.

## Sources

- Sword acquires Kaia Health, Jan 2026: https://swordhealth.com/newsroom/sword-acquires-kaia-health, https://www.fiercehealthcare.com/ai-and-machine-learning/sword-health-buys-kaia-health-285m-deal-expand-its-footprint-us-germany
- Hinge Health TrueMotion: https://hingehealth.com/computer-vision, https://rnd.hingehealth.com/blog/seeing-what-isnt-there-3d-pose-estimation
- MDR Rule 11 / MDCG 2019-11: https://health.ec.europa.eu/document/download/b45335c5-1679-4c71-a91c-fc7a4d37f12b_en, https://blog.johner-institute.com/regulatory-affairs/mdr-rule-11/
- Mutuelle prevention benefits: https://www.jechange.fr/assurance/mutuelle-sante/news/mutuelle-forfait-sport-rentree-remboursement-licence-salle, https://www.magnolia.fr/mutuelle-sante/garanties/forfait-prevention
