# Review — Toplam Workflow Guide (Local Supertonic M4)

## Creative calls

- Built “One Patient, One Record”: one synthetic encounter
  (`SAMPLE Adaeze Okafor`, `LUTH-LAG-26-01088`) moves from facility entry
  through ICD-11 normalisation, consent-based context, privacy enforcement,
  offline retry, batch/OCR import, and the government aggregate.
- Used real product surfaces and real control names so a clinician can map each
  action directly to the app. Context questions appear only where the product
  exposes them, including the under-18 protection and national-only k≥10 gate.
- Kept the same visual system as the promo: forest, warm paper, mint, clay,
  Newsreader display, and Manrope operational labels.
- Used the local Supertonic M4 male voice and bundled soft click/whoosh cues.
  No music bed was added because no local music generator or signed-in catalog
  was available.
- “The Disconnected Clinic” and “Count to Source” were written but not built:
  the first under-serves ICD-11/context entry, and the second starts from the
  ministry rather than the facility workflow the guide must teach.

## Measured and looked at

- `hyperframes check --json`: `ok: true`; 0 lint, runtime, layout, or contrast
  errors/warnings; 1 layout info and 6 craft warnings.
- Visually reviewed the review-beat, seam, contact, and 360 px phone sheets.
- Output: 72.77 s, 1920×1080, 30 fps, H.264 video, AAC audio at 48 kHz stereo.
- `hyperframes audio --json`: −22.3 LUFS integrated, −7.5 dBTP true peak,
  0 clipped samples, and no audio warnings.
- The audio was measured, not heard. Nobody auditioned pronunciation, vocal
  performance, or subjective mix balance by ear.

## Weakest shot

The mint flood between the consent and privacy scenes (around 31.8 s), and the
shorter mint wipe into Batch & OCR (around 49.5 s), read as near-blank colour
cards for several frames. With more time, I would replace them with a masked
privacy-gate wipe that carries the facility card into the k≥10 boundary and
then into the scanned register, so even the transitions explain the system.

## Intentional warnings

- The five grouped small-type warnings are secondary product chrome—sidebar
  metadata, menu hints, “Adult only” tags, Excel notes, and chart captions at
  19–27 px. They preserve the real dashboard density; the spoken instruction
  and primary values remain above the 28 px reading floor.
- The offline toast (“Encounter saved offline…”) is held 2.73 s against a
  2.85 s advisory. The queue state, toast icon, cursor action, and voiceover
  repeat the same result, so the frame remains understandable.
- The cursor touching the “7–8 hours” label is informational only and occurs
  during the live click, as it would in the product.

## Not checked

- No one listened to the final MP4 by ear.
- No native-speaker pronunciation review or clinical workflow sign-off was
  performed.
