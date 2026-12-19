# Toplam

Toplam is a Nigeria-focused health data platform for recording patient encounters, normalising diagnoses to ICD-11, and publishing privacy-preserving aggregate intelligence to government.

The product has two frontends:

- **Government portal** — de-identified dashboards for disease burden, geography, age, sex, observed context associations, and model-ready exports.
- **Facility portal** — patient records, ICD-11 encounter entry, consent-based context questions, Excel/CSV batch import, local OCR for printed registers, and an offline sync queue.

> The bundled dataset is synthetic demonstration data. It does not contain real patient records.

## What is implemented

- **ICD-11 normalisation** — 22 high-priority conditions with local synonyms, abbreviations and reviewed fuzzy matching.
- **Two isolated SQLite databases** — `data/facility.db` contains patient-level records; `data/aggregate.db` contains only aggregate cells and facility registry metadata.
- **Minimum cell suppression** — standard aggregates use `k = 5`; sensitive context correlations use `k = 10`.
- **Nigerian geography** — all 36 states and the FCT with 774 curated LGAs, available through searchable dropdowns.
- **Searchable selectors** — states, LGAs, diseases, medicines, sex, age bands, outcomes and context questions.
- **Excel schema** — downloadable workbook with `PatientEncounters`, `Reference_Locations`, `Reference_ICD11`, `Reference_Medications` and `Instructions`.
- **Local OCR** — Tesseract.js plus image enhancement and table-layout reconstruction run in the browser. A printed or photographed spreadsheet image is never uploaded for OCR.
- **Offline-first submissions** — encounters and imports are written to IndexedDB first, then synced with stable client IDs so retries do not double-count.
- **Consent-based context data** — recent tobacco/alcohol use, last exercise or sport, usual sleep, and adult-only sexual-health context for national correlation analysis.
- **Prescription history** — every consultation records structured medicines or an explicit no-medicine decision, with diagnosis linkage, dose, frequency, route and duration.
- **Prescription intelligence** — national, suppressed medicine–disease–age–sex–disposition aggregates for observational hypothesis generation, never presented as causal effectiveness.
- **Curated drug catalogue** — 49 Nigerian essential medicines across 44 classes, with generic names, aliases, forms, strengths, routes and common diagnosis hints in [`shared/medications.json`](shared/medications.json).
- **Dark mode** — persistent light/dark theme across landing, government and facility interfaces, with a no-flash initial theme script.

## Quick start

Prerequisites: Node.js 24+ (the backend uses the built-in `node:sqlite` module).

```bash
npm install
npm run migrate
npm run dev
```

Open:

- Landing: `http://localhost:5173/`
- Government: `http://localhost:5173/admin`
- Facility: `http://localhost:5173/facility`

The API runs on `http://127.0.0.1:8787` during development. Vite proxies `/api` to it.

### Production-style run

```bash
npm run build
npm start
```

The Node server serves the built frontend and API from `http://127.0.0.1:8787`.

### Vercel demo deployment

The repository includes a Vercel configuration and a shared Node.js Function at
`api/index.mjs` for the existing API. Vercel serves the Vite build as static
assets and routes `/api/*` to the function.

The interactive pitch deck is available at `/pitch-deck`, with PDF and PPTX
downloads from the same route.

On Vercel, the two SQLite databases are created under `/tmp/toplam-data` and
seeded with the synthetic demonstration dataset on cold start. Vercel Functions
have ephemeral filesystems, so writes made in the browser are suitable for a
live demo or preview but are not durable across function instances. For
production persistence, replace the local SQLite adapter with a hosted database
such as Turso/libSQL or Postgres using the same `server/db.mjs` interface.

## Data architecture

### Facility plane — `data/facility.db`

- `facilities`
- `patients` — names, hospital numbers, DOB/age, phone, residence and ward
- `encounters`
- `encounter_diagnoses` — original clinical wording plus selected ICD-11 code/title
- `encounter_context` — consented enumerated context answers
- `prescriptions` — structured medicines linked to the encounter and selected ICD-11 diagnosis
- `encounter_prescription_status` — distinguishes `prescribed`, `none` and legacy `not_recorded` consultations
- `import_jobs`
- `sync_batches`
- `schema_migrations`

### Government plane — `data/aggregate.db`

- `facility_registry` — institution metadata only
- `surveillance_aggregates` — facility-contributed monthly counts by state, LGA, age band, sex and ICD-11 disease
- `correlation_aggregates` — **national-only quarterly** counts by disease, context question and answer; no facility, state or LGA column
- `prescription_aggregates` — **national-only quarterly** counts by medicine, ICD-11 diagnosis, age band, sex and encounter disposition group; no patient, facility, state or LGA column
- `privacy_config` — `k_threshold = 5`, `sensitive_k_threshold = 10`
- `audit_logs`
- `schema_migrations`

The government API never queries the facility database. The aggregate database does not contain a `patients` or `encounters` table.

## Privacy model

- Direct identifiers stay in the facility plane.
- Government responses contain counts, shares and labels only.
- Every standard published chart cell is filtered at `k = 5`.
- Sensitive context is:
  - consent-based;
  - enumerated only (no free text);
  - hidden for under-18 patients where restricted;
  - aggregated nationally by quarter;
  - never linked to facility, state or LGA;
  - suppressed below `k = 10`.
- Per-context `prefer_not_to_say` is stored but excluded from observed association signals.
- Context associations are explicitly labelled descriptive, unadjusted and non-causal.
- Prescription aggregates use k=5 suppression and never include geography. “Routine treated” vs “escalated” is encounter disposition, not clinical effectiveness; severity, comorbidity and co-prescribing are unadjusted confounders.

The design follows Nigeria Data Protection Act 2023 principles: purpose limitation, minimum necessary data, confidentiality and storage limitation. This repository is a product implementation, not a legal compliance certification.

## Context questions

The questions are defined once in [`shared/context-questions.json`](shared/context-questions.json) and used by the server, encounter form and Excel importer.

| Question | Values | Visibility |
| --- | --- | --- |
| Tobacco use | never, former, current, prefer not to say | Consent required |
| Alcohol use | never, occasional, weekly, daily, prefer not to say | Consent required |
| Last exercise or sport | today, 2–3 days, within week, 2–4 weeks, over month, never, prefer not to say | Consent required |
| Usual sleep | under 5, 5–6, 7–8, 9+, prefer not to say | Consent required |
| Last sexual intercourse | within week, within month, 1–6 months, over 6 months, never, prefer not to say | Adult 18+, consent required |
| New sexual partner | yes, no, prefer not to say | Adult 18+, consent required |

## Excel and OCR import

Download the facility-specific template from **Facility portal → Bulk & OCR import**. The workbook contains:

1. `PatientEncounters` — one encounter per row, with three synthetic examples.
2. `Reference_Locations` — all 37 states/FCT and 774 curated LGAs.
3. `Reference_ICD11` — the configured ICD-11 priority catalogue.
4. `Reference_Medications` — the curated drug catalogue with codes, classes, forms, strengths, routes, defaults and aliases.
5. `Instructions` — field definitions, privacy rules and OCR guidance.

Required encounter columns:

`hospital_number`, `patient_name`, `sex`, `state`, `lga`, `encounter_date`, `disease_text`

Optional columns include `facility_code`, `date_of_birth`, `age_years`, `ward`, `phone`, `icd11_code`, `outcome`, and the consent/context fields.

Prescription columns include `medication_text` (semicolon-separated catalogue medicines), `medication_dose`, `medication_frequency`, `medication_duration_days`, `no_medication` and `no_medication_reason`. Unknown medicine names flag the row for review.

For a printed or photographed sheet:

1. Keep the header row visible and photograph straight from above.
2. Upload the image or use **Try synthetic sample**.
3. Toplam enhances the image, reads it with the bundled English OCR model, reconstructs the table and maps diagnoses to ICD-11.
4. Review rows, map any unrecognised diagnosis, then commit.

Images and source workbooks are parsed locally in the browser. Only structured rows enter the offline queue and facility API.

## Disconnected hospitals

Every manual encounter and batch row is written to IndexedDB (`toplam-facility-offline`) before network contact.

- Stable submission IDs make retries idempotent.
- The sync endpoint returns per-item accepted/rejected results.
- Rejected items stay in **Sync Centre** as `Needs attention`.
- Reconnecting triggers automatic sync.
- A safe facility summary is cached for offline viewing; recent patient rows are not included in that cache.

For production deployment, a facility-hosted local server or desktop wrapper should back up the browser queue, and the browser profile should be protected by OS-level encryption and access controls.

## Prescription history and analysis

The encounter form records one or more structured medicines or an explicit no-medicine decision. Each medicine links to an ICD-11 diagnosis and stores dose, frequency, route and duration in the facility plane.

The facility **Patient register** shows the latest medicine per patient and a searchable prescription history by patient, hospital number, medicine, class or diagnosis.

The government **Prescriptions** view groups de-identified national data by medicine, diagnosis, age band, sex and encounter disposition (`treated` vs admitted/referred/died). The contrast is intentionally labelled observational and non-causal: a medicine given to sicker patients can appear worse even when it is appropriate. The view is for signal generation and research design, not prescribing guidance.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start API and Vite development server |
| `npm run build` | Type-check and build production assets |
| `npm start` | Serve production assets and API |
| `npm run migrate` | Apply idempotent SQLite migrations |
| `npm run reseed` | Reset the demo data and rebuild aggregates |
| `npm run locations:sync` | Regenerate the 774-LGA dataset from the source package |
| `npm test` | Run server privacy, mapping, sync, context and prescription tests |

## Demo facilities

The synthetic dataset includes nine Nigerian facilities across Lagos, Oyo, Kaduna, Enugu, Kano, Imo, Rivers, FCT and Adamawa. The facility selector in the sidebar is a prototype switcher; production access should bind staff accounts to one institution.

## Production boundaries

This build intentionally focuses on the core data workflow. Before live clinical use, add:

- SSO, role-based access control and facility tenancy checks;
- TLS termination, encrypted volumes and managed backup/restore;
- retention and deletion workflows aligned with facility policy and NDPA obligations;
- a production connection to the full WHO ICD-11 MMS/Foundation API if the full catalogue and postcoordination are required;
- expansion from the curated starter drug catalogue to a governed NEML/NAFDAC formulary with versioning and local protocol review;
- operational monitoring and an independent security/privacy assessment.

## References

- [WHO — International Classification of Diseases](https://www.who.int/standards/classifications/classification-of-diseases)
- [WHO — 2025 ICD-11 update](https://www.who.int/philippines/news/detail-global/14-02-2025-who-releases-2025-update-to-the-international-classification-of-diseases-(icd-11))
- [WHO — ICD API and FHIR support](https://icd.who.int/docs/icd-api/ICDAPI-FHIR-Support/)
- [Nigeria Data Protection Commission](https://ndpc.gov.ng/Home/About)
