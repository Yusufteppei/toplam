# Promo specification

GOAL: Make a government or hospital leader understand why fragmented diagnosis
names are a national planning problem and why Toplam's ICD-11 aggregate layer is
the fix.

OUTPUT: HyperFrames, 1920×1080, 30 fps. Local Supertonic version 39.3 s.
YarnGPT version 37.4 s with identical scenes and timing scaled to that voice.

TIME: Local version 39.32 s = 1,180 frames. YarnGPT version 37.38 s = 1,122
frames. Scene boundaries align to the generated voice timing file.

LOOK:
- Grounds: forest `#082D23`, deep green `#0C3D2F`, warm paper `#F7F4EC`, soft
  cream `#FEFCF7`.
- Ink: cream `#FFFDF8` on forest; ink `#183128` on paper.
- Accents: mint `#72C79E` for unified data and privacy-safe counts; clay
  `#E2A070` for conflict, warnings, and observed evidence.
- Type: Newsreader 400/600 for display, 68–104 px with -3% tracking; Manrope
  variable 500–800 for operational labels, 26–42 px. No type below 26 px.
- Surfaces: flat solid planes with 2 px borders and a single 0 18px 42px
  rgba(0,0,0,.16) shadow on product surfaces. No glow, bloom, floating particles,
  or decorative gradients.

OBJECTS:
- Three clinic register strips with real product labels and values: `HIGH BP`,
  `HTN`, `BP 160/100`.
- The product's diagnosis picker rows: `BA00 Essential hypertension`,
  `1F40 Malaria`, `1B10 Pulmonary TB`.
- A facility record card with `SAMPLE Adaeze Okafor`, `LUTH-LAG-26-01088`,
  `35 · Female`, `Mushin, Lagos`.
- The real facility OCR sample image and six verified OCR rows.
- The real Toplam logo SVG from the product.

MOTION:
- Entrances: `power4.out`, 18–28 frames.
- Camera / handoffs: `power2.inOut`, 24–36 frames.
- Exits and collapses: `power3.in`, 14–20 frames.
- No idle breathing or looping motion. Titles land and hold still.

SHOTS:
1. `0.0–8.71 s` — Hook. Three register strips arrive from the right; a large
   “3 names.” line lands; “0 comparable totals” swings in clay; the strips
   collapse to a single vertical spine for the match cut.
2. `8.71–15.96 s` — ICD-11 reveal. Paper ground; “TEN NAMES. ONE CODE.” wipes
   in; three mapping rows advance with mint code chips; a forest panel grows
   from the `BA00` chip to hand off to the privacy world.
3. `15.96–25.01 s` — Privacy. Facility card moves toward a thick mint boundary;
   names are stripped at the gate and a real government dashboard is revealed
   with a clip-path wipe; `k=5` and “41 cells withheld” land.
4. `25.01–33.31 s` — Proof montage. Offline queue saves then syncs; printed
   register image is scanned and OCR rows land; real context signals appear
   with `+24.1 pp` and `-25.3 pp`, labelled non-causal and national-only.
5. `33.31–39.32 s` — Claim and end card. Real disease bars draw from the
   aggregate values; the frame clears to the actual brand mark and wordmark;
   “Every case counted. No one exposed.” holds at least two seconds.

BANNED:
- Glow, bloom, neon, particles, or decorative rings.
- Purple/blue gradients or glass cards.
- Three feature cards in a row.
- A title over a dimmed screenshot or a small product window in an empty canvas.
- Logo docked in a corner before the end card.
- Everything fading and sliding up on the same curve.
- Invented UI states or invented statistics.
- Causal language for context associations.

QA:
- `0.2 s`: the three conflicting labels and `0 comparable totals` are already
  readable.
- `10.8 s`: all three local-name-to-ICD-11 mappings are legible.
- `18.0 s`: the facility/gate/government boundary reads without narration.
- `27.8 s`: offline/OCR proof is legible at phone width.
- `36.5 s`: brand lockup and claim are clear and uncropped.
