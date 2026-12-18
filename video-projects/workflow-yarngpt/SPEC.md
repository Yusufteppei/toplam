# Workflow guide specification

GOAL: Teach a facility clinician to record one encounter correctly—including
ICD-11 mapping, consent-based context, offline saving and batch/OCR import—and
show how that record becomes a safe government aggregate.

OUTPUT: HyperFrames, 1920×1080, 30 fps. Local Supertonic version 72.7 s.
YarnGPT version 70.0 s with the same scenes and timing scaled to that voice.

TIME: Local 72.7 s = 2,181 frames. YarnGPT 70.0 s = 2,100 frames. Scene starts
follow the generated voice timing file.

LOOK:
- Facility ground: dark product surface `#0E1714` with `#15201B` cards,
  `#2A3933` borders, cream `#F7F4EC` ink and mint `#72C79E` actions.
- Privacy and government ground: forest `#082D23`, `#0B3D2E` panels, mint
  `#72C79E`, clay `#E2A070` for evidence and warnings.
- Type: Manrope variable 500–800 for product labels, 28–44 px; Newsreader
  400/600 for chapter statements, 64–88 px. Nothing meant to be read below
  26 px at 1080p.
- Real product surfaces: 18–22 px radii, 1 px borders, restrained 0 18px 48px
  contact shadows. No glow, particles, decorative gradients, or floating UI.

OBJECTS:
- Real facility workspace screenshot and real “New encounter” label.
- Searchable state/LGA controls with `Lagos`, `Mushin`, and real LGA options.
- Product diagnosis picker showing `High BP` → `BA00 Essential hypertension`.
- Consent toggle and context fields from the product, including
  `Last exercise or sport`, `Usual sleep`, `Last sexual intercourse`, and
  `New sexual partner`.
- The real printed-register sample image and six verified OCR rows.
- Sync Centre states and product toast copy.
- The real government metrics: `8,752`, `9`, `187`, `22`, `41`; context
  signals `HIV × New partner +24.1 pp` and `Depression × 7–8h sleep −25.3 pp`.

MOTION:
- UI clicks: cursor enters in 18 frames, click at the action frame, result on
  the next frame.
- Entrances: `power4.out`, 20–28 frames.
- Focus moves: `power2.inOut`, 24–34 frames.
- No bobbing, pulsing loops, or repeated slide-up entrances.

SHOTS:
1. `0.0–7.46 s` — Open the encounter. Real facility overview establishes the
   workspace; cursor reaches `New encounter`; patient details card lands with
   `SAMPLE Adaeze Okafor` and `LUTH-LAG-26-01088`.
2. `7.46–21.53 s` — Location and diagnosis. `Lagos` is selected in searchable
   state; `Mushin` follows; the diagnosis field resolves `High BP` to
   `BA00 Essential hypertension`; chips cycle `Malaria fever → 1F40` and
   `Pulmonary TB → 1B10`; original wording is shown as preserved for audit.
3. `21.53–31.77 s` — Consent and context. Consent toggle fills mint; context
   fields appear; `Last exercise or sport` selects “Within the last week”;
   `Usual sleep` selects “7–8 hours”; adult-only sexual-health fields reveal
   with the `Adult only · national aggregate` tag.
4. `31.77–40.90 s` — Privacy. An under-18 patient panel hides sexual-health
   questions; sensitive answers pass a national-only gate; state, LGA and
   facility tags are removed; `k ≥ 10` lands; two real observed signals appear.
5. `40.90–49.54 s` — Offline. Connection flips to Offline; the encounter is
   accepted into the local queue with a toast; reconnection flips the status to
   Connected and the queue count moves from 1 to 0 with no duplication.
6. `49.54–58.32 s` — Batch and OCR. Real printed-sheet image is scanned; rows
   populate with ICD-11 mappings; Excel schema facts (`774 LGAs`, `22 ICD-11
   reference rows`) appear; `Commit 6 rows` lands the real import toast.
7. `58.32–68.28 s` — Government. Real aggregate dashboard values animate:
   disease bars, LGAs, age/sex summary, and national context signals, labelled
   observed and not causal.
8. `68.28–72.7 s` — End. Brand mark and wordmark land with
   `Record once. Count safely.`

BANNED:
- Generic feature-card rows or bullet slides.
- Invented UI controls or labels that differ from the app.
- Reading an entire script as on-screen paragraphs.
- Glow, particles, generic gradients, or floating dashboard windows.
- Toggle loops or bouncy UI motion.
- Claiming causal relationships from context associations.

QA:
- `2.0 s`: real workspace and `New encounter` are legible.
- `10.5 s`: `Lagos` and `Mushin` are selected in searchable controls.
- `15.0 s`: diagnosis mapping and preserved original term are clear.
- `25.0 s`: consent and visible context controls read correctly.
- `34.5 s`: minor protection and national k=10 rules are unmistakable.
- `44.0 s`: offline save and queue state are legible at phone width.
- `53.0 s`: OCR rows and ICD-11 codes are legible.
- `62.0 s`: government metrics use the real current values.
