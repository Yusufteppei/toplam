import {
  ArrowRight,
  History,
  Pill,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  getFacilityPatients,
  getFacilityPrescriptionHistory,
} from '../../lib/api';
import { formatDate, formatNumber, initials, titleCase } from '../../lib/format';
import type {
  Facility,
  FacilityPrescriptionHistory,
  PatientResponse,
} from '../../types';

interface PatientRecordsPanelProps {
  facility: Facility;
  onNewEncounter: () => void;
}

export function PatientRecordsPanel({
  facility,
  onNewEncounter,
}: PatientRecordsPanelProps) {
  const [search, setSearch] = useState('');
  const [patientData, setPatientData] = useState<PatientResponse | null>(null);
  const [historyData, setHistoryData] =
    useState<FacilityPrescriptionHistory | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError('');
      Promise.all([
        getFacilityPatients(facility.id, search),
        getFacilityPrescriptionHistory(facility.id, search),
      ])
        .then(([patients, history]) => {
          if (cancelled) return;
          setPatientData(patients);
          setHistoryData(history);
        })
        .catch(() => {
          if (!cancelled) {
            setError(
              'Patient records are stored at the facility and cannot be loaded while this device is disconnected.',
            );
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 240);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [facility.id, search]);

  return (
    <div className="panel-page">
      <div className="panel-heading-row">
        <div>
          <span className="eyebrow">Facility-only records</span>
          <h2>Patient register</h2>
          <p>
            Names and hospital numbers remain in the facility database. They are
            never sent to the government aggregate plane.
          </p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={onNewEncounter}>
          <UserPlus size={15} />
          New encounter
        </button>
      </div>

      <div className="records-toolbar">
        <div className="table-search">
          <Search size={17} />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search patients, hospital numbers or medicines…"
            aria-label="Search patient records"
          />
        </div>
        <div className="records-count">
          <Users size={16} />
          <span>
            {patientData ? formatNumber(patientData.total) : '—'} registered patients
          </span>
        </div>
      </div>

      <div className="records-privacy-note">
        <ShieldCheck size={16} />
        <span>
          This table is facility-scoped. The government dashboard cannot query any
          of these fields.
        </span>
      </div>

      <div className="records-table-card">
        {error ? (
          <div className="empty-panel empty-panel--compact">
            <span className="empty-panel-icon"><Users size={21} /></span>
            <h2>Patient register unavailable offline</h2>
            <p>{error}</p>
          </div>
        ) : loading && !patientData ? (
          <div className="table-skeleton">
            {Array.from({ length: 6 }).map((_, index) => (
              <div className="table-skeleton-row" key={index}>
                <span />
                <span />
                <span />
                <span />
              </div>
            ))}
          </div>
        ) : patientData?.patients.length ? (
          <div className={`table-scroll ${loading ? 'is-refreshing' : ''}`}>
            <table className="data-table patient-table">
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Age / sex</th>
                  <th>Residence</th>
                  <th>Latest ICD-11 diagnosis</th>
                  <th>Latest prescription</th>
                  <th>Last visit</th>
                </tr>
              </thead>
              <tbody>
                {patientData.patients.map((patient) => (
                  <tr key={patient.id}>
                    <td>
                      <div className="patient-cell">
                        <span className="patient-avatar">{initials(patient.fullName)}</span>
                        <div>
                          <strong>{patient.fullName}</strong>
                          <small>{patient.hospitalNumber}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      {patient.ageYears} years
                      <small className="table-subline">{titleCase(patient.sex)}</small>
                    </td>
                    <td>
                      {patient.lgaName}
                      <small className="table-subline">{patient.stateName}</small>
                    </td>
                    <td>
                      {patient.latestIcd11Code ? (
                        <>
                          <code className="icd-chip">{patient.latestIcd11Code}</code>
                          <small className="table-subline">{patient.latestIcd11Title}</small>
                        </>
                      ) : (
                        <span className="muted">No diagnosis</span>
                      )}
                    </td>
                    <td>
                      {patient.latestPrescription ? (
                        <>
                          <strong>{patient.latestPrescription}</strong>
                          <small className="table-subline">
                            {patient.prescriptionCount} recorded medicine
                            {patient.prescriptionCount === 1 ? '' : 's'}
                          </small>
                        </>
                      ) : (
                        <span className="muted">None recorded</span>
                      )}
                    </td>
                    <td>
                      {formatDate(patient.lastVisit)}
                      {patient.ward && (
                        <small className="table-subline">{patient.ward}</small>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-panel empty-panel--compact">
            <span className="empty-panel-icon"><Users size={21} /></span>
            <h2>{search ? 'No matching patients' : 'No patient records yet'}</h2>
            <p>
              {search
                ? `No patient name or hospital number matches “${search}”.`
                : 'Record a new encounter or import an existing register to get started.'}
            </p>
            {!search && (
              <button type="button" className="btn btn-primary btn-sm" onClick={onNewEncounter}>
                Record first encounter
                <ArrowRight size={14} />
              </button>
            )}
          </div>
        )}
      </div>

      <div className="records-table-card prescription-history-card">
        <div className="prescription-history-head">
          <div>
            <span className="eyebrow">Prescription history</span>
            <h3>Medicines issued at this facility</h3>
            <p>
              Every structured medicine stays in the facility plane, linked to
              the consultation and ICD-11 diagnosis.
            </p>
          </div>
          {historyData && (
            <div className="rx-doc-coverage">
              <span className="rx-doc-icon"><Pill size={17} /></span>
              <div>
                <strong>{historyData.summary.documentationRate}%</strong>
                <small>prescription decisions documented</small>
              </div>
            </div>
          )}
        </div>

        {historyData && (
          <div className="rx-summary-strip">
            <span>
              <strong>{formatNumber(historyData.summary.totalPrescriptionItems)}</strong>
              medicine items
            </span>
            <span>
              <strong>{formatNumber(historyData.summary.encountersWithPrescriptions)}</strong>
              consultations with prescriptions
            </span>
            <span>
              <strong>{formatNumber(historyData.summary.encountersWithoutMedication)}</strong>
              documented no-medicine decisions
            </span>
            <span>
              <strong>{formatNumber(historyData.summary.encountersNotRecorded)}</strong>
              not yet documented
            </span>
          </div>
        )}

        {error ? (
          <div className="empty-panel empty-panel--compact">
            <span className="empty-panel-icon"><History size={21} /></span>
            <h2>Prescription history unavailable offline</h2>
            <p>{error}</p>
          </div>
        ) : loading && !historyData ? (
          <div className="table-skeleton">
            {Array.from({ length: 4 }).map((_, index) => (
              <div className="table-skeleton-row" key={index}>
                <span />
                <span />
                <span />
                <span />
              </div>
            ))}
          </div>
        ) : historyData?.history.length ? (
          <div className={`table-scroll ${loading ? 'is-refreshing' : ''}`}>
            <table className="data-table prescription-history-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Patient</th>
                  <th>Diagnosis</th>
                  <th>Medicine</th>
                  <th>Dose / frequency</th>
                  <th>Outcome</th>
                </tr>
              </thead>
              <tbody>
                {historyData.history.map((item) => (
                  <tr key={item.id}>
                    <td>{formatDate(item.encounterDate)}</td>
                    <td>
                      <strong>{item.patientName}</strong>
                      <small className="table-subline">{item.hospitalNumber}</small>
                    </td>
                    <td>
                      <code className="icd-chip">{item.diagnosisCode}</code>
                      <small className="table-subline">{item.diagnosisTitle}</small>
                    </td>
                    <td>
                      <strong>{item.medicationName}</strong>
                      <small className="table-subline">{item.medicationClass}</small>
                    </td>
                    <td>
                      {[item.dose, item.frequency].filter(Boolean).join(' · ') || '—'}
                      {item.durationDays !== null && (
                        <small className="table-subline">
                          {item.durationDays} day{item.durationDays === 1 ? '' : 's'}
                        </small>
                      )}
                    </td>
                    <td>{titleCase(item.outcome)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-panel empty-panel--compact">
            <span className="empty-panel-icon"><Pill size={21} /></span>
            <h2>{search ? 'No matching prescriptions' : 'No prescription history yet'}</h2>
            <p>
              {search
                ? `No medicine, patient, hospital number or diagnosis matches “${search}”.`
                : 'Record a consultation to start building the facility prescription history.'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
