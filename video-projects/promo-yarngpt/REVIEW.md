# Review — Toplam Promo (YarnGPT Emma)

## Creative calls

- Reused the “The Names” scenes and visual system from the local-voice promo so
  the two deliverables isolate the voice choice rather than changing the story.
- Kept the YarnGPT Emma male voice timing as the master and rescaled every
  scene boundary and animation from the generated timing file.
- Showed the actual Toplam brand, OCR sample register, diagnosis mappings, and
  synthetic aggregate values; no invented UI or statistics were added.
- Used bundled soft UI click/whoosh effects and no music bed because no local
  music generator or signed-in catalog was available.
- “The Missing Denominator” and “The 2AM Clinic” were written but not built
  because “The Names” makes ICD-11 the centre of the argument.

## Measured and looked at

- `hyperframes check --json`: `ok: true`; 0 lint, runtime, or layout errors;
  0 layout warnings; 1 layout info, 1 contrast warning, and 5 craft warnings.
- Visually reviewed the shared promo review-beat, seam, contact, and 360 px
  phone sheets; YarnGPT uses the same scene art with timing scaled to its voice.
- Output: 37.50 s, 1920×1080, 30 fps, H.264 video, AAC audio at 48 kHz stereo.
- `hyperframes audio --json`: −18.6 LUFS integrated, −1.0 dBTP true peak,
  0 clipped samples, and no audio warnings.
- The audio was measured, not heard. Nobody auditioned pronunciation, vocal
  performance, or subjective mix balance by ear.

## Weakest shot

The privacy reveal (`promo-s3`) is still the softest transition: the right-hand
aggregate area begins as a dark field before the wipe. With more time, I would
animate the identifier stripping and field emergence rather than letting the
gate statement do most of the visual work.

## Intentional warnings

- The decorative clay mapping arrow `→` measures 2.18:1 contrast on warm paper;
  the adjacent mapping rows and code chips already communicate the relationship.
- The sample hospital number (1.07 s vs 1.275 s) and the scaled-in “What
  crosses the boundary” heading (measured at 1.42 px during its zoom entrance)
  are brief or transient parts of the product demonstration.
- Four secondary YarnGPT lines run slightly under the advisory reading floor:
  the offline sentence (2.73 s vs 3.075 s), the context sample size (1.835 s vs
  1.95 s), and the non-causal qualifier (1.499 s vs 1.725 s). The voiceover
  repeats the claims, the key labels remain visible, and the qualifier is
  preserved rather than cut.
- Product-chrome labels remain at 22–27 px to match the real interface; the
  main narrative and key values stay above the 28 px floor on the phone sheet.
- The one-frame “Sync Centre” overlap is informational during the card handoff.

## Not checked

- No one listened to the final MP4 by ear.
- No native-speaker pronunciation review or legal/brand sign-off was performed.
