import {
  CalendarDays,
  CheckCircle2,
  HeartPulse,
  Info,
  LockKeyhole,
  Loader2,
  MapPin,
  Plus,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
  WifiOff,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DiagnosisPicker } from '../../components/DiagnosisPicker';
import { SearchableSelect } from '../../components/SearchableSelect';
import {
  createQueueItem,
  enqueueItems,
  flushQueue,
} from '../../lib/offline';
import { getLgaChoices } from '../../lib/locations';
import { todayIso } from '../../lib/format';
import { CONTEXT_QUESTIONS } from '../../lib/context';
import type {
  EncounterPayload,
  Facility,
  Icd11Entry,
  MetaResponse,
  Sex,
} from '../../types';

interface NewEncounterPanelProps {
  facility: Facility;
  meta: MetaResponse | null;
  online: boolean;
  onSaved: (notice: { message: string; tone: 'success' | 'info' | 'error' }) => void;
  onGoSync: () => void;
}

interface DiagnosisDraft {
  key: string;
  code: string;
  title: string;
  originalText: string;
}

interface FormErrors {
  fullName?: string;
  hospitalNumber?: string;
  age?: string;
  encounterDate?: string;
  diagnoses?: string;
}

function makeDraft(): DiagnosisDraft {
  return {
    key: Math.random().toString(36).slice(2, 9),
    code: '',
    title: '',
    originalText: '',
  };
}

function ageOnDate(dateOfBirth: string, encounterDate: string): number | null {
  if (!dateOfBirth || !encounterDate) return null;
  const dob = new Date(`${dateOfBirth}T00:00:00`);
  const seen = new Date(`${encounterDate}T00:00:00`);
  if (Number.isNaN(dob.getTime()) || Number.isNaN(seen.getTime()) || dob > seen) {
    return null;
  }
  let age = seen.getFullYear() - dob.getFullYear();
  const monthDelta = seen.getMonth() - dob.getMonth();
  if (
    monthDelta < 0 ||
    (monthDelta === 0 && seen.getDate() < dob.getDate())
  ) {
    age -= 1;
  }
  return Math.max(age, 0);
}

function generateHospitalNumber(facility: Facility): string {
  const year = String(new Date().getFullYear()).slice(2);
  const suffix = String(Math.floor(Math.random() * 99999) + 1).padStart(5, '0');
  return `${facility.code}-${year}-${suffix}`;
}

export function NewEncounterPanel({
  facility,
  meta,
  online,
  onSaved,
  onGoSync,
}: NewEncounterPanelProps) {
  const [fullName, setFullName] = useState('');
  const [hospitalNumber, setHospitalNumber] = useState('');
  const [sex, setSex] = useState<Sex>('female');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [ageYears, setAgeYears] = useState('');
  const [phone, setPhone] = useState('');
  const [stateCode, setStateCode] = useState(facility.stateCode);
  const [lgaCode, setLgaCode] = useState(facility.lgaCode);
  const [ward, setWard] = useState('');
  const [encounterDate, setEncounterDate] = useState(todayIso());
  const [outcome, setOutcome] = useState('treated');
  const [diagnoses, setDiagnoses] = useState<DiagnosisDraft[]>([makeDraft()]);
  const [contextConsent, setContextConsent] = useState(false);
  const [contextAnswers, setContextAnswers] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{
    tone: 'success' | 'info' | 'error';
    message: string;
  } | null>(null);

  const stateOptions = useMemo(
    () =>
      (meta?.states ?? []).map((state) => ({
        value: state.id,
        label: state.name,
        description: `${state.lgaCount} LGAs`,
        keywords: [state.code],
      })),
    [meta],
  );

  const lgaOptions = useMemo(
    () => getLgaChoices(stateCode),
    [stateCode],
  );

  useEffect(() => {
    const age = Number(ageYears);
    if (!Number.isFinite(age) || age >= 18) return;
    setContextAnswers((current) => {
      const next = { ...current };
      let changed = false;
      for (const question of CONTEXT_QUESTIONS) {
        if (question.minAge > age && next[question.key]) {
          delete next[question.key];
          changed = true;
        }
      }
      return changed ? next : current;
    });
  }, [ageYears]);

  const resetForm = () => {
    setFullName('');
    setHospitalNumber('');
    setSex('female');
    setDateOfBirth('');
    setAgeYears('');
    setPhone('');
    setStateCode(facility.stateCode);
    setLgaCode(facility.lgaCode);
    setWard('');
    setEncounterDate(todayIso());
    setOutcome('treated');
    setDiagnoses([makeDraft()]);
    setContextConsent(false);
    setContextAnswers({});
    setErrors({});
  };

  const handleDateOfBirth = (value: string) => {
    setDateOfBirth(value);
    const derived = ageOnDate(value, encounterDate);
    if (derived !== null) setAgeYears(String(derived));
  };

  const handleEncounterDate = (value: string) => {
    setEncounterDate(value);
    if (dateOfBirth) {
      const derived = ageOnDate(dateOfBirth, value);
      if (derived !== null) setAgeYears(String(derived));
    }
  };

  const updateDiagnosis = (
    index: number,
    entry: Icd11Entry | null,
    typedText: string,
  ) => {
    setDiagnoses((current) =>
      current.map((diagnosis, currentIndex) =>
        currentIndex === index
          ? {
              ...diagnosis,
              code: entry?.code ?? '',
              title: entry?.shortTitle ?? '',
              originalText: entry
                ? typedText || entry.shortTitle
                : '',
            }
          : diagnosis,
      ),
    );
    if (entry) {
      setErrors((current) => ({ ...current, diagnoses: undefined }));
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setNotice(null);
    const nextErrors: FormErrors = {};
    if (!fullName.trim()) nextErrors.fullName = 'Enter the patient’s full name.';
    if (!hospitalNumber.trim()) {
      nextErrors.hospitalNumber = 'Enter or generate a hospital number.';
    }
    const numericAge = Number(ageYears);
    if (
      ageYears === '' ||
      !Number.isFinite(numericAge) ||
      numericAge < 0 ||
      numericAge > 130
    ) {
      nextErrors.age = 'Enter a valid age or date of birth.';
    }
    if (!encounterDate) nextErrors.encounterDate = 'Choose the encounter date.';
    const mappedDiagnoses = diagnoses.filter((diagnosis) => diagnosis.code);
    if (!mappedDiagnoses.length) {
      nextErrors.diagnoses = 'Select at least one ICD-11 diagnosis.';
    }
    if (!stateCode || !lgaCode) {
      nextErrors.hospitalNumber =
        nextErrors.hospitalNumber ?? 'Choose the patient’s state and LGA.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      const payload: EncounterPayload = {
        patient: {
          hospitalNumber: hospitalNumber.trim(),
          fullName: fullName.trim(),
          dateOfBirth: dateOfBirth || undefined,
          ageYears: numericAge,
          sex,
          phone: phone.trim() || undefined,
          stateCode,
          stateName:
            meta?.states.find((state) => state.id === stateCode)?.name ??
            facility.stateName,
          lgaCode,
          lgaName:
            lgaOptions.find((lga) => lga.value === lgaCode)?.label ??
            facility.lgaName,
          ward: ward.trim() || undefined,
        },
        encounter: {
          encounterDate,
          outcome,
          source: 'manual',
        },
        diagnoses: mappedDiagnoses.map((diagnosis) => ({
          originalText: diagnosis.originalText || diagnosis.title,
          icd11Code: diagnosis.code,
        })),
      };
      if (contextConsent) {
        const contextPayload: Record<string, string> = {};
        for (const question of CONTEXT_QUESTIONS) {
          const answer = contextAnswers[question.key];
          if (!answer || (question.minAge > 0 && numericAge < question.minAge)) {
            continue;
          }
          contextPayload[question.key] = answer;
        }
        payload.contextConsent = true;
        payload.context = contextPayload;
      }

      const queueItem = createQueueItem(
        facility.id,
        'manual',
        `New encounter · ${fullName.trim()}`,
        payload,
      );
      await enqueueItems([queueItem]);

      let resultMessage = '';
      let tone: 'success' | 'info' | 'error' = 'success';
      try {
        const syncResult = await flushQueue(facility.id);
        if (syncResult.skippedOffline || syncResult.pending > 0) {
          resultMessage = online
            ? 'Encounter saved on this device. It is queued and will sync shortly.'
            : 'Encounter saved offline. It will sync automatically when this device reconnects.';
          tone = 'info';
        } else if (syncResult.rejected > 0) {
          resultMessage =
            'Encounter saved locally but the server needs attention. Open Sync Centre to review.';
          tone = 'error';
        } else {
          resultMessage =
            'Encounter saved, normalised to ICD-11, and added to the facility aggregate.';
          tone = 'success';
        }
      } catch {
        resultMessage =
          'Encounter is safely queued on this device. The sync server was unavailable and will be retried.';
        tone = 'info';
      }

      setNotice({ tone, message: resultMessage });
      resetForm();
      onSaved({ message: resultMessage, tone });
    } catch (error) {
      setNotice({
        tone: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'The encounter could not be saved.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="panel-page encounter-page">
      <div className="panel-heading-row">
        <div>
          <span className="eyebrow">Facility workflow</span>
          <h2>Record a patient encounter</h2>
          <p>
            Use familiar clinical wording. Toplam preserves the original term and
            normalises it to one ICD-11 code for aggregation.
          </p>
        </div>
        <div className={`connection-chip ${online ? 'is-online' : 'is-offline'}`}>
          {online ? <CheckCircle2 size={15} /> : <WifiOff size={15} />}
          {online ? 'Online · saves and syncs' : 'Offline · saves locally'}
        </div>
      </div>

      <div className="form-privacy-strip">
        <ShieldCheck size={17} />
        <div>
          <strong>Minimum necessary data</strong>
          <span>
            Patient identifiers stay in this facility database. Government
            aggregates receive only month, age band, sex, LGA and ICD-11 counts.
          </span>
        </div>
      </div>

      {notice && (
        <div className={`inline-notice inline-notice--${notice.tone}`} role="status">
          {notice.tone === 'success' ? (
            <CheckCircle2 size={18} />
          ) : notice.tone === 'info' ? (
            <Info size={18} />
          ) : (
            <Info size={18} />
          )}
          <span>{notice.message}</span>
          {notice.tone !== 'success' && (
            <button type="button" className="text-link" onClick={onGoSync}>
              Open Sync Centre
            </button>
          )}
        </div>
      )}

      <form className="encounter-form" onSubmit={handleSubmit} noValidate>
        <section className="form-card">
          <div className="form-card-heading">
            <span className="form-section-icon"><UserRound size={18} /></span>
            <div>
              <h3>Patient details</h3>
              <p>Stored only inside the facility plane.</p>
            </div>
          </div>
          <div className="form-grid form-grid--two">
            <div className="field">
              <label className="field-label" htmlFor="patient-name">
                Full name <span className="required-mark">*</span>
              </label>
              <input
                id="patient-name"
                className={`text-input ${errors.fullName ? 'has-error' : ''}`}
                value={fullName}
                onChange={(event) => {
                  setFullName(event.target.value);
                  setErrors((current) => ({ ...current, fullName: undefined }));
                }}
                placeholder="e.g. Adaeze Okafor"
                autoComplete="off"
              />
              {errors.fullName && <span className="field-error">{errors.fullName}</span>}
            </div>

            <div className="field">
              <label className="field-label" htmlFor="hospital-number">
                Hospital number <span className="required-mark">*</span>
              </label>
              <div className="input-with-action">
                <input
                  id="hospital-number"
                  className={`text-input ${errors.hospitalNumber ? 'has-error' : ''}`}
                  value={hospitalNumber}
                  onChange={(event) => {
                    setHospitalNumber(event.target.value);
                    setErrors((current) => ({
                      ...current,
                      hospitalNumber: undefined,
                    }));
                  }}
                  placeholder="e.g. LUTH-LAG-26-00124"
                  autoComplete="off"
                />
                <button
                  type="button"
                  className="input-action-btn"
                  onClick={() => setHospitalNumber(generateHospitalNumber(facility))}
                  title="Generate a hospital number"
                >
                  <Sparkles size={14} />
                  Generate
                </button>
              </div>
              {errors.hospitalNumber && (
                <span className="field-error">{errors.hospitalNumber}</span>
              )}
            </div>

            <SearchableSelect
              label="Sex"
              value={sex}
              onChange={(value) => setSex(value as Sex)}
              options={[
                { value: 'female', label: 'Female' },
                { value: 'male', label: 'Male' },
                { value: 'other', label: 'Other' },
                { value: 'unknown', label: 'Unknown' },
              ]}
            />

            <div className="field">
              <label className="field-label" htmlFor="phone">
                Phone number <span className="optional-mark">optional</span>
              </label>
              <input
                id="phone"
                className="text-input"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="0803 000 0000"
                inputMode="tel"
                autoComplete="off"
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="date-of-birth">
                Date of birth <span className="optional-mark">optional</span>
              </label>
              <input
                id="date-of-birth"
                type="date"
                className="text-input"
                value={dateOfBirth}
                onChange={(event) => handleDateOfBirth(event.target.value)}
                max={encounterDate}
              />
              <span className="field-help">Age is calculated automatically.</span>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="age-years">
                Age in years <span className="required-mark">*</span>
              </label>
              <input
                id="age-years"
                type="number"
                min={0}
                max={130}
                className={`text-input ${errors.age ? 'has-error' : ''}`}
                value={ageYears}
                onChange={(event) => {
                  setAgeYears(event.target.value);
                  setErrors((current) => ({ ...current, age: undefined }));
                }}
                placeholder="e.g. 34"
              />
              {errors.age && <span className="field-error">{errors.age}</span>}
            </div>
          </div>
        </section>

        <section className="form-card">
          <div className="form-card-heading">
            <span className="form-section-icon form-section-icon--sand"><MapPin size={18} /></span>
            <div>
              <h3>Residence & encounter</h3>
              <p>Searchable Nigerian states and LGAs. Only LGA and month are aggregated.</p>
            </div>
          </div>
          <div className="form-grid form-grid--two">
            <SearchableSelect
              label="State"
              value={stateCode}
              onChange={(value) => {
                setStateCode(value);
                const choices = getLgaChoices(value);
                setLgaCode(
                  value === facility.stateCode
                    ? facility.lgaCode
                    : choices[0]?.value ?? '',
                );
              }}
              options={stateOptions}
              placeholder="Search Nigerian states…"
              searchPlaceholder="Type a state or FCT…"
            />
            <SearchableSelect
              label="Local government area"
              value={lgaCode}
              onChange={setLgaCode}
              options={lgaOptions}
              placeholder="Search LGAs…"
              searchPlaceholder="Type an LGA…"
              disabled={!stateCode}
            />

            <div className="field">
              <label className="field-label" htmlFor="ward">
                Ward or community <span className="optional-mark">optional</span>
              </label>
              <input
                id="ward"
                className="text-input"
                value={ward}
                onChange={(event) => setWard(event.target.value)}
                placeholder="e.g. Ward 4"
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="encounter-date">
                Encounter date <span className="required-mark">*</span>
              </label>
              <input
                id="encounter-date"
                type="date"
                className={`text-input ${errors.encounterDate ? 'has-error' : ''}`}
                value={encounterDate}
                max={todayIso()}
                onChange={(event) => handleEncounterDate(event.target.value)}
              />
              {errors.encounterDate && (
                <span className="field-error">{errors.encounterDate}</span>
              )}
            </div>

            <SearchableSelect
              label="Outcome"
              value={outcome}
              onChange={setOutcome}
              options={[
                { value: 'treated', label: 'Treated' },
                { value: 'admitted', label: 'Admitted' },
                { value: 'referred', label: 'Referred' },
                { value: 'died', label: 'Died' },
              ]}
            />
          </div>
        </section>

        <section className="form-card diagnosis-form-card">
          <div className="form-card-heading">
            <span className="form-section-icon form-section-icon--blue"><CalendarDays size={18} /></span>
            <div>
              <h3>Diagnosis and ICD-11 normalisation</h3>
              <p>
                Type familiar wording such as “high BP”, “malaria fever” or “pulmonary TB”.
                Choose the reviewed ICD-11 match.
              </p>
            </div>
          </div>
          <div className="diagnosis-drafts">
            {diagnoses.map((diagnosis, index) => (
              <div className="diagnosis-draft" key={diagnosis.key}>
                <DiagnosisPicker
                  label={index === 0 ? 'Primary diagnosis' : `Secondary diagnosis ${index}`}
                  value={diagnosis.code}
                  originalText={diagnosis.originalText}
                  onChange={(entry, typedText) =>
                    updateDiagnosis(index, entry, typedText)
                  }
                  placeholder={
                    index === 0
                      ? 'Search malaria, high BP, TB, sickle cell, ICD-11 code…'
                      : 'Search a secondary diagnosis…'
                  }
                />
                {index > 0 && (
                  <button
                    type="button"
                    className="icon-danger-button"
                    onClick={() =>
                      setDiagnoses((current) =>
                        current.filter((item) => item.key !== diagnosis.key),
                      )
                    }
                    aria-label="Remove secondary diagnosis"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            ))}
          </div>
          {errors.diagnoses && (
            <span className="field-error diagnosis-error">{errors.diagnoses}</span>
          )}
          {diagnoses.length < 3 && (
            <button
              type="button"
              className="btn btn-ghost btn-sm add-diagnosis-btn"
              onClick={() => setDiagnoses((current) => [...current, makeDraft()])}
            >
              <Plus size={15} />
              Add secondary diagnosis
            </button>
          )}
          <div className="mapping-principle-note">
            <Sparkles size={16} />
            <span>
              The original clinical wording is kept with the record for audit,
              while every aggregate is keyed by the selected ICD-11 code.
            </span>
          </div>
        </section>

        <section className="form-card context-form-card">
          <div className="form-card-heading">
            <span className="form-section-icon form-section-icon--rose">
              <HeartPulse size={18} />
            </span>
            <div>
              <h3>Patient context & social determinants</h3>
              <p>
                Optional, consent-based answers help the nation observe patterns
                between recent habits, activity, sleep and disease—without
                exposing individuals or places.
              </p>
            </div>
          </div>

          <label className={`consent-toggle ${contextConsent ? 'is-checked' : ''}`}>
            <input
              type="checkbox"
              checked={contextConsent}
              onChange={(event) => {
                setContextConsent(event.target.checked);
                if (!event.target.checked) setContextAnswers({});
              }}
            />
            <span className="consent-checkmark">
              {contextConsent ? <CheckCircle2 size={17} /> : null}
            </span>
            <span>
              <strong>Patient consents to de-identified context aggregation</strong>
              <small>
                Context answers are aggregated nationally by quarter with k≥10.
                They never carry the patient name, facility, state, LGA or exact date.
              </small>
            </span>
          </label>

          {contextConsent ? (
            <div className="context-question-grid">
              {CONTEXT_QUESTIONS.filter(
                (question) =>
                  question.minAge === 0 ||
                  (Number(ageYears) || 0) >= question.minAge,
              ).map((question) => (
                <div className="context-question-field" key={question.key}>
                  <SearchableSelect
                    label={question.label}
                    value={contextAnswers[question.key] ?? ''}
                    onChange={(value) =>
                      setContextAnswers((current) => ({
                        ...current,
                        [question.key]: value,
                      }))
                    }
                    options={question.answers.map((answer) => ({
                      value: answer.value,
                      label: answer.label,
                    }))}
                    placeholder="Not recorded"
                    searchPlaceholder={`Search ${question.shortLabel.toLowerCase()}…`}
                    helperText={question.description}
                    clearable
                  />
                  {question.sensitive && (
                    <span className="sensitive-chip">
                      <LockKeyhole size={12} />
                      Adult only · national aggregate
                    </span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="context-locked-note">
              <LockKeyhole size={16} />
              <span>
                Context fields are hidden until consent is recorded. The clinical
                encounter can still be saved without this section.
              </span>
            </div>
          )}

          <div className="mapping-principle-note">
            <ShieldCheck size={16} />
            <span>
              No free-text notes are collected here. Sensitive questions are hidden
              for patients under 18. The raw answer stays in the facility record;
              government only receives suppressed national counts.
            </span>
          </div>
        </section>

        <div className="form-submit-bar">
          <div className="submit-safety">
            <ShieldCheck size={17} />
            <span>
              <strong>Offline-safe save.</strong> The record is written to this device
              first, then sent with a stable submission ID to prevent duplicate counts.
            </span>
          </div>
          <button type="submit" className="btn btn-primary btn-lg" disabled={saving}>
            {saving ? <Loader2 size={18} className="spin" /> : <Save size={18} />}
            {saving ? 'Saving encounter…' : 'Save & sync encounter'}
          </button>
        </div>
      </form>
    </div>
  );
}
