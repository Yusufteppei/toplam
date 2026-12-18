import {
  ArrowRight,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { getFacilityPatients } from '../../lib/api';
import { formatDate, formatNumber, initials, titleCase } from '../../lib/format';
import type { Facility, PatientResponse } from '../../types';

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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError('');
      getFacilityPatients(facility.id, search)
        .then((result) => {
          if (!cancelled) setPatientData(result);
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
            placeholder="Search by patient name or hospital number…"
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
    </div>
  );
}
