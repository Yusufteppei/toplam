# Toplam usage guide

## 1. Government user

1. Open **Government view**.
2. Choose a period, state, LGA, disease, age band or sex. Selectors are searchable.
3. Read the national picture:
   - reported cases and reporting facilities;
   - most reported ICD-11 conditions;
   - monthly trend;
   - state and LGA burden;
   - age and sex distribution.
4. Open **Context signals** to review observed, non-causal patterns from consented context data. Sensitive answers are national-only and suppressed below `k = 10`.
5. Open **Prescriptions** to compare observed medicine–diagnosis patterns by age and sex. The view uses national data only and labels encounter disposition as unadjusted and non-causal—not prescribing guidance.
6. Export the current de-identified release as CSV or JSON. Sub-threshold cells are omitted and the privacy threshold is included in metadata.

## 2. Facility user — record an encounter

1. Open **Facility portal** and confirm the active facility.
2. Choose **New encounter**.
3. Enter patient name, hospital number (or press **Generate**), sex, age or date of birth, phone and residence.
4. Select state and LGA using the searchable dropdowns.
5. Set encounter date and outcome.
6. Search the primary diagnosis using familiar wording such as `high BP`, `malaria fever`, `pulmonary TB` or `sickle cell`. Select the ICD-11 match.
7. Optionally add secondary diagnoses.
8. Record the prescription:
   - add one or more medicines from the searchable drug catalogue, or tick **No medicine was issued** and choose a reason;
   - confirm the diagnosis each medicine is for;
   - review the pre-filled dose, frequency, route and duration, and adjust if needed.
9. Optionally record patient context:
   - tick the consent box first;
   - choose answers for tobacco, alcohol, exercise and sleep;
   - for patients aged 18+, choose whether to record last sexual intercourse and recent new partner;
   - sensitive questions are hidden automatically for under-18 patients.
10. Press **Save & sync encounter**.

The encounter is written to this device first. If online, it syncs immediately. If offline, it waits in **Sync Centre**.

## 3. Facility user — Excel batch upload

1. Open **Bulk & OCR import**.
2. Press **Download Excel schema**.
3. Delete the sample rows and enter real encounters in `PatientEncounters`.
4. Use `Reference_Locations`, `Reference_ICD11` and `Reference_Medications` for valid codes.
5. Fill `medication_text` with one or more catalogue medicines separated by semicolons, plus dose/frequency/duration columns. Use `no_medication=yes` when no medicine was issued.
6. Upload the `.xlsx`, `.xls` or `.csv` file.
7. Review the validated preview. Correct any ICD-11 mappings using **Map ICD-11** or **Change**, and resolve any unrecognised medicine.
8. Select valid rows and press **Commit**.

## 4. Facility user — OCR from a printed register

1. Photograph or scan the printed spreadsheet with the header row visible.
2. Open **Bulk & OCR import** and choose the image (or **Use camera**).
3. Keep the tab open while the local OCR engine runs.
4. Review the reconstructed rows and ICD-11 mappings.
5. If a header or row was misread, open **Review or correct OCR transcript**, edit it, and press **Re-parse edited transcript**.
6. Commit the selected valid rows.

The image stays in the browser and is never uploaded.

## 5. Offline operation and Sync Centre

- The topbar shows **Connected** or **Offline**.
- New records and imports continue to save locally while offline.
- Open **Sync Centre** to see pending items, rejections and recent sync receipts.
- When internet returns, Toplam syncs automatically.
- **Retry** returns a rejected item to the pending queue.
- **Discard** removes a local queued record from this device and cannot be undone.

## 6. Privacy quick reference

| Data | Where it stays |
| --- | --- |
| Name, hospital number, DOB, phone | Facility database only |
| Exact encounter date | Facility database only |
| Age band, sex, LGA, month, ICD-11 | Aggregate plane |
| Prescription history | Facility database only |
| Medicine, ICD-11, age band, sex and disposition group | National prescription aggregate; no geography; `k = 5` |
| Context answers | Facility record + national quarterly correlation aggregate |
| Sensitive context | National quarterly aggregate only; no state, LGA or facility |
| Government exports | Counts only; sub-threshold cells omitted |

## 7. Theme

Use the sun/moon button in the top navigation to switch between light and dark mode. The preference is stored on this device.
