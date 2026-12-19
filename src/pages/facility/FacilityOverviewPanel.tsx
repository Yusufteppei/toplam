import {
  ArrowRight,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  FileSpreadsheet,
  MapPin,
  Plus,
  ScanLine,
  ShieldCheck,
  Stethoscope,
  UploadCloud,
  WifiOff,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDate, formatNumber, formatShortDate, titleCase } from '../../lib/format';
import type { Facility, FacilityOverview, QueueItem } from '../../types';

interface FacilityOverviewPanelProps {
  facility: Facility;
  overview: FacilityOverview | null;
  pendingCount: number;
  attentionCount: number;
  queue: QueueItem[];
  online: boolean;
  snapshotAt: string | null;
  onGoTab: (tab: 'record' | 'import' | 'sync' | 'records') => void;
}

const sourceLabels: Record<string, string> = {
  manual: 'Manual',
  excel: 'Excel',
  ocr_scan: 'OCR scan',
  csv: 'CSV',
  offline_sync: 'Offline sync',
};

export function FacilityOverviewPanel({
  facility,
  overview,
  pendingCount,
  attentionCount,
  queue,
  online,
  snapshotAt,
  onGoTab,
}: FacilityOverviewPanelProps) {
  if (!overview) {
    return (
      <div className="empty-panel">
        <span className="empty-panel-icon"><WifiOff size={22} /></span>
        <h2>{online ? 'Loading facility overview' : 'No offline snapshot yet'}</h2>
        <p>
          {online
            ? 'Connecting to the facility database.'
            : 'Connect once to cache a privacy-safe summary for offline viewing. Your queued records are still safe on this device.'}
        </p>
      </div>
    );
  }

  const maxDiagnosis = overview.topDiseases[0]?.cases || 1;

  return (
    <div className="facility-overview">
      <div className="facility-hero-card">
        <div>
          <div className="facility-hero-label">
            <Building2 size={15} />
            {facility.facilityType} · {facility.ownership}
          </div>
          <h2>{facility.name}</h2>
          <p>
            <MapPin size={14} /> {facility.lgaName}, {facility.stateName}
            <span className="dot-separator">·</span>
            <span className="facility-code">{facility.code}</span>
          </p>
        </div>
        <div className="facility-hero-actions">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onGoTab('record')}
          >
            <Plus size={15} />
            New encounter
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onGoTab('import')}
          >
            <UploadCloud size={15} />
            Import register
          </button>
        </div>
      </div>

      {snapshotAt && (
        <div className="offline-snapshot-banner">
          <WifiOff size={16} />
          <span>
            Showing a cached summary from {formatShortDate(snapshotAt)}. Recent
            patient rows are hidden while disconnected.
          </span>
        </div>
      )}

      {(pendingCount > 0 || attentionCount > 0) && (
        <button
          type="button"
          className="queue-alert-banner"
          onClick={() => onGoTab('sync')}
        >
          <span className="queue-alert-icon">
            {attentionCount > 0 ? <Clock3 size={18} /> : <WifiOff size={18} />}
          </span>
          <span>
            <strong>
              {pendingCount > 0
                ? `${pendingCount} record${pendingCount === 1 ? '' : 's'} waiting to sync`
                : `${attentionCount} record${attentionCount === 1 ? '' : 's'} need attention`}
            </strong>
            <small>
              {attentionCount > 0
                ? 'Open Sync Centre to review the server response before retrying.'
                : 'Saved safely on this device. They will sync automatically when online.'}
            </small>
          </span>
          <ChevronRight size={17} />
        </button>
      )}

      <section className="kpi-grid facility-kpi-grid" aria-label="Facility summary">
        <article className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-icon"><Stethoscope size={18} /></span>
            <span className="kpi-trend kpi-trend--neutral">Facility-only</span>
          </div>
          <strong className="kpi-value">{formatNumber(overview.stats.totalPatients)}</strong>
          <span className="kpi-label">Registered patients</span>
          <p className="kpi-footnote">Visible only inside this hospital portal</p>
        </article>
        <article className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-icon kpi-icon--sand"><CalendarDays size={18} /></span>
            <span className="kpi-trend kpi-trend--good">
              <CheckCircle2 size={13} /> Current month
            </span>
          </div>
          <strong className="kpi-value">{formatNumber(overview.stats.thisMonthEncounters)}</strong>
          <span className="kpi-label">Encounters this month</span>
          <p className="kpi-footnote">
            {formatNumber(overview.stats.totalEncounters)} total recorded
          </p>
        </article>
        <article className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-icon kpi-icon--blue"><ShieldCheck size={18} /></span>
            <span className="kpi-trend kpi-trend--good">ICD-11</span>
          </div>
          <strong className="kpi-value">{overview.stats.mappingRate}%</strong>
          <span className="kpi-label">Mapping confidence</span>
          <p className="kpi-footnote">Diagnoses normalised to the shared catalog</p>
        </article>
        <article className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-icon kpi-icon--clay">
              {online ? <CheckCircle2 size={18} /> : <WifiOff size={18} />}
            </span>
            <span className={`kpi-trend ${online ? 'kpi-trend--good' : 'kpi-trend--warn'}`}>
              {online ? 'Connected' : 'Offline'}
            </span>
          </div>
          <strong className="kpi-value">{formatNumber(pendingCount)}</strong>
          <span className="kpi-label">Pending sync</span>
          <p className="kpi-footnote">
            {attentionCount > 0
              ? `${attentionCount} need attention`
              : pendingCount === 0
                ? 'Everything on this device is synced'
                : 'Stored locally in the offline queue'}
          </p>
        </article>
      </section>

      <section className="facility-chart-grid">
        <article className="chart-card facility-volume-card">
          <div className="card-heading">
            <div>
              <span className="card-kicker">Facility activity</span>
              <h2>Encounter volume</h2>
            </div>
            <span className="card-note">Last 12 months</span>
          </div>
          <div className="chart-wrap chart-wrap--facility-trend">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={overview.monthlyTrend}
                margin={{ top: 12, right: 10, bottom: 0, left: -24 }}
              >
                <defs>
                  <linearGradient id="facilityTrendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--chart-primary)" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="var(--chart-primary)" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--chart-grid)" />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--chart-muted)', fontSize: 11 }}
                  interval="preserveStartEnd"
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'var(--chart-muted)', fontSize: 11 }}
                />
                <Tooltip
                  content={({ active, payload, label }) =>
                    active && payload?.length ? (
                      <div className="chart-tooltip">
                        <span>{label}</span>
                        <strong>{formatNumber(Number(payload[0].value))} encounters</strong>
                      </div>
                    ) : null
                  }
                />
                <Area
                  type="monotone"
                  dataKey="cases"
                  stroke="var(--chart-primary)"
                  strokeWidth={2.4}
                  fill="url(#facilityTrendFill)"
                  dot={false}
                  activeDot={{ r: 5, fill: '#e79a62', stroke: '#fff', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="chart-card facility-conditions-card">
          <div className="card-heading">
            <div>
              <span className="card-kicker">At this facility</span>
              <h2>Most recorded diagnoses</h2>
            </div>
            <span className="card-note">ICD-11</span>
          </div>
          <div className="facility-disease-list">
            {overview.topDiseases.map((item, index) => (
              <div className="facility-disease-row" key={item.code}>
                <span className="facility-disease-rank">{index + 1}</span>
                <div className="facility-disease-main">
                  <div>
                    <strong>{item.title}</strong>
                    <code>{item.code}</code>
                  </div>
                  <div className="mini-track">
                    <span style={{ width: `${(item.cases / maxDiagnosis) * 100}%` }} />
                  </div>
                </div>
                <span className="facility-disease-count">{formatNumber(item.cases)}</span>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="facility-lower-grid">
        <article className="chart-card recent-patients-card">
          <div className="card-heading">
            <div>
              <span className="card-kicker">Facility-only records</span>
              <h2>Recent encounters</h2>
            </div>
            <button
              type="button"
              className="text-link"
              onClick={() => onGoTab('records')}
            >
              View all <ArrowRight size={14} />
            </button>
          </div>
          {overview.recentEncounters.length ? (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Patient</th>
                    <th>Age / sex</th>
                    <th>Diagnosis</th>
                    <th>Prescription</th>
                    <th>Seen</th>
                    <th>Source</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.recentEncounters.slice(0, 8).map((encounter) => (
                    <tr key={encounter.id}>
                      <td>
                        <div className="patient-cell">
                          <span className="patient-avatar">
                            {encounter.patientName
                              .split(' ')
                              .slice(0, 2)
                              .map((part) => part[0])
                              .join('')}
                          </span>
                          <div>
                            <strong>{encounter.patientName}</strong>
                            <small>{encounter.hospitalNumber}</small>
                          </div>
                        </div>
                      </td>
                      <td>{encounter.ageYears} · {titleCase(encounter.sex)}</td>
                      <td>
                        <div className="diagnosis-cell">
                          <strong>{encounter.icd11Title}</strong>
                          <span>
                            <code>{encounter.icd11Code}</code>
                            {encounter.originalText &&
                              encounter.originalText.toLowerCase() !==
                                encounter.icd11Title.toLowerCase() && (
                                <em>from “{encounter.originalText}”</em>
                              )}
                          </span>
                        </div>
                      </td>
                      <td>
                        {encounter.prescriptionCount > 0 ? (
                          <>
                            <strong>{encounter.prescriptionSummary}</strong>
                            <small className="table-subline">
                              {encounter.prescriptionCount} medicine
                              {encounter.prescriptionCount === 1 ? '' : 's'}
                            </small>
                          </>
                        ) : (
                          <span className="muted">No medicine recorded</span>
                        )}
                      </td>
                      <td>{formatDate(encounter.encounterDate)}</td>
                      <td>
                        <span className={`source-pill source-pill--${encounter.source}`}>
                          {sourceLabels[encounter.source] ?? titleCase(encounter.source)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="chart-empty">
              {snapshotAt
                ? 'Patient rows are not cached for offline viewing.'
                : 'No encounters recorded yet. Add the first record or import a register.'}
            </div>
          )}
        </article>

        <aside className="facility-side-stack">
          <article className="chart-card source-mix-card">
            <div className="card-heading">
              <div>
                <span className="card-kicker">How data arrives</span>
                <h2>Entry channels</h2>
              </div>
            </div>
            <div className="source-mix-list">
              {overview.sourceMix.map((item) => (
                <div className="source-mix-row" key={item.source}>
                  <span className="source-mix-icon">
                    {item.source === 'ocr_scan' ? (
                      <ScanLine size={16} />
                    ) : item.source === 'excel' || item.source === 'csv' ? (
                      <FileSpreadsheet size={16} />
                    ) : (
                      <Stethoscope size={16} />
                    )}
                  </span>
                  <span>{sourceLabels[item.source] ?? titleCase(item.source)}</span>
                  <strong>{formatNumber(item.cases)}</strong>
                </div>
              ))}
            </div>
          </article>

          <article className="facility-queue-preview">
            <div className="queue-preview-head">
              <span className="queue-preview-icon">
                {online ? <CheckCircle2 size={18} /> : <WifiOff size={18} />}
              </span>
              <div>
                <strong>{online ? 'Connection healthy' : 'Working offline'}</strong>
                <span>
                  {pendingCount > 0
                    ? `${pendingCount} record${pendingCount === 1 ? '' : 's'} queued on this device`
                    : 'No records waiting for sync'}
                </span>
              </div>
            </div>
            {queue.length > 0 && (
              <div className="queue-preview-list">
                {queue.slice(0, 3).map((item) => (
                  <div className="queue-preview-item" key={item.id}>
                    <span>{item.payload.patient.fullName}</span>
                    <small>{item.label}</small>
                  </div>
                ))}
              </div>
            )}
            <button
              type="button"
              className="btn btn-secondary btn-sm btn-full"
              onClick={() => onGoTab('sync')}
            >
              Open Sync Centre
              <ChevronRight size={15} />
            </button>
          </article>
        </aside>
      </section>
    </div>
  );
}
