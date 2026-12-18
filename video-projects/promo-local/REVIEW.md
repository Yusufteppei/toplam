# Review — Toplam Promo (Local Supertonic M2)

## Creative calls

- Built “The Names”: three real clinic register labels (`HIGH BP`, `HTN`,
  `BP 160/100`) become one ICD-11 code, then cross the privacy gate into the
  national aggregate.
- Put the ICD-11 argument in the first two seconds so a viewer with no health
  informatics background sees the planning problem before seeing the product.
- Used the real Toplam palette, logo, OCR sample image, diagnosis labels, and
  aggregate values. Motion is restrained: entrances, handoffs, and exits only;
  no looping decoration.
- Used the local Supertonic M2 male voice and bundled soft UI click/whoosh
  effects. There is no music bed because no local music generator or signed-in
  music catalog was available.
- Wrote but did not build “The Missing Denominator” and “The 2AM Clinic”; both
  delayed the ICD-11 explanation that this promo is meant to deliver.

## Measured and looked at

- `hyperframes check --json`: `ok: true`; 0 lint, runtime, or layout errors;
  0 layout warnings; 1 layout info, 1 contrast warning, and 3 craft warnings.
- Visually reviewed the review-beat, seam, contact, and 360 px phone sheets.
- Output: 39.43 s, 1920×1080, 30 fps, H.264 video, AAC audio at 48 kHz stereo.
- `hyperframes audio --json`: −21.7 LUFS integrated, −3.7 dBTP true peak,
  0 clipped samples, and no audio warnings.
- The audio was measured, not heard. Nobody auditioned pronunciation, vocal
  performance, or subjective mix balance by ear.

## Weakest shot

The privacy reveal (`promo-s3`) is the least expressive shot: the aggregate
panel on the right stays dark until the clip-path wipe exposes the dashboard,
so the gate copy carries more of the transition than the movement does. With
more time, I would replace the dark hold with an animated field-by-field
redaction pass so the viewer sees identifiers leave before the aggregate
appears.

## Intentional warnings

- The clay mapping arrow `→` measures 2.18:1 contrast on warm paper. It is a
  decorative connector; row adjacency and the mint ICD-11 code still carry the
  mapping, and changing its colour would weaken the clay/evidence pairing.
- The ICD-11 extensibility footnote is held 2.26 s against a 2.40 s advisory,
  and the sample hospital number is held 1.17 s against 1.275 s. Both are
  secondary labels; the core claim and code remain up longer and are spoken in
  the voiceover.
- Product-chrome labels sit at 22–27 px to preserve the real interface
  hierarchy. The checker also measures one scaled-in label at 2.6 px during its
  zoom entrance. The primary copy stays above the 28 px floor and the key text
  was checked on the 360 px phone sheet.
- The “Sync Centre” overlap is informational only and lasts one sampled frame
  during the offline-card handoff; it is not a layout warning or error.

## Not checked

- No one listened to the final MP4 by ear.
- No native-speaker pronunciation review or legal/brand sign-off was performed.
