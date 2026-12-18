# Review — Toplam Workflow Guide (YarnGPT Jude)

## Creative calls

- Reused the “One Patient, One Record” scene sequence from the local-voice
  workflow guide so both versions teach the identical product path.
- Took timing from the YarnGPT Jude male voice and rescaled scene starts,
  holds, cursor moves, and entrances to match it.
- Preserved the real facility, privacy, offline, OCR, and government values,
  including the national-only context signals labelled observed and not causal.
- Used bundled soft UI clicks/whoosh and no music bed because no local music
  generator or signed-in catalog was available.
- “The Disconnected Clinic” and “Count to Source” were written but not built
  because the forward clinician workflow is the guide’s main teaching goal.

## Measured and looked at

- `hyperframes check --json`: `ok: true`; 0 lint, runtime, layout, or contrast
  errors/warnings; 2 layout infos and 7 craft warnings.
- Visually reviewed the shared workflow review-beat, seam, contact, and 360 px
  phone sheets; YarnGPT scales the same scene art to its timing.
- Output: 70.07 s, 1920×1080, 30 fps, H.264 video, AAC audio at 48 kHz stereo.
- `hyperframes audio --json`: −19.1 LUFS integrated, −1.1 dBTP true peak,
  0 clipped samples, and no audio warnings.
- The audio was measured, not heard. Nobody auditioned pronunciation, vocal
  performance, or subjective mix balance by ear.

## Weakest shot

The mint colour flood between consent and privacy (around 30 s) and the mint
wipe into Batch & OCR (around 48 s) are the least informative moments. With
more time, I would make the transition a redaction gate that visibly strips
identifiers and carries the same card into the scanned register.

## Intentional warnings

- Six grouped small-type warnings are secondary product chrome at 19–27 px:
  sidebar context, menu hints, “Adult only” tags, Excel notes, and dashboard
  captions. The real density is intentional; primary values and the spoken
  instruction remain readable at phone width.
- One offline toast line runs 2.73 s against a 2.85 s advisory. The queue
  state, icon, cursor action, and male voiceover repeat the result.
- The two layout infos—a cursor brush across “Within the last week” and the
  “Offline”/“Connected” handoff—are momentary actions or crossfades, not
  persistent collisions.

## Not checked

- No one listened to the final MP4 by ear.
- No native-speaker pronunciation review or clinical workflow sign-off was
  performed.
