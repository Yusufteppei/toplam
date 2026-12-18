import {
  AlertTriangle,
  CheckCircle2,
  CloudOff,
  Database,
  Loader2,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { formatShortDate, titleCase } from '../../lib/format';
import type { FacilityOverview, QueueItem } from '../../types';

interface SyncCentrePanelProps {
  queue: QueueItem[];
  overview: FacilityOverview | null;
  online: boolean;
  syncing: boolean;
  onSync: () => void;
  onRetry: (id: string) => void;
  onDiscard: (id: string) => void;
}

const sourceLabels: Record<string, string> = {
  manual: 'Manual encounter',
  excel: 'Excel batch',
  ocr_scan: 'OCR scan',
  csv: 'CSV batch',
  offline_sync: 'Offline sync',
};

export function SyncCentrePanel({
  queue,
  overview,
  online,
  syncing,
  onSync,
  onRetry,
  onDiscard,
}: SyncCentrePanelProps) {
  const pending = queue.filter((item) => item.status === 'pending');
  const attention = queue.filter((item) => item.status === 'needs_attention');
  const lastSync = overview?.recentSyncs?.[0];

  return (
    <div className="panel-page sync-page">
      <div className="panel-heading-row">
        <div>
          <span className="eyebrow">Offline continuity</span>
          <h2>Sync Centre</h2>
          <p>
            Every submission is written to this device before the network is
            contacted. Retries reuse the same submission ID, so records are never
            counted twice.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={onSync}
          disabled={!online || syncing || pending.length === 0}
        >
          {syncing ? (
            <Loader2 size={15} className="spin" />
          ) : (
            <RefreshCw size={15} />
          )}
          {syncing ? 'Syncing…' : online ? 'Sync now' : 'Waiting for network'}
        </button>
      </div>

      <div className="sync-status-grid">
        <article className={`sync-status-card ${online ? 'is-online' : 'is-offline'}`}>
          <span className="sync-status-icon">
            {online ? <Wifi size={20} /> : <WifiOff size={20} />}
          </span>
          <div>
            <span>Connection</span>
            <strong>{online ? 'Connected' : 'Working offline'}</strong>
            <small>
              {online
                ? 'Queued records can sync now.'
                : 'New records continue to queue on this device.'}
            </small>
          </div>
        </article>
        <article className="sync-status-card">
          <span className="sync-status-icon sync-status-icon--sand">
            <CloudOff size={20} />
          </span>
          <div>
            <span>Waiting to sync</span>
            <strong>{pending.length}</strong>
            <small>Protected locally with stable client IDs</small>
          </div>
        </article>
        <article className="sync-status-card">
          <span className="sync-status-icon sync-status-icon--clay">
            <AlertTriangle size={20} />
          </span>
          <div>
            <span>Needs attention</span>
            <strong>{attention.length}</strong>
            <small>Server rejected; review before retrying</small>
          </div>
        </article>
        <article className="sync-status-card">
          <span className="sync-status-icon sync-status-icon--blue">
            <CheckCircle2 size={20} />
          </span>
          <div>
            <span>Last server sync</span>
            <strong className="sync-status-date">
              {lastSync ? formatShortDate(lastSync.receivedAt) : 'Not yet'}
            </strong>
            <small>
              {lastSync
                ? `${lastSync.acceptedCount} accepted · ${lastSync.rejectedCount} rejected`
                : 'Will update after the first successful batch'}
            </small>
          </div>
        </article>
      </div>

      {!online && (
        <div className="offline-guidance">
          <WifiOff size={18} />
          <div>
            <strong>You can keep working without internet</strong>
            <p>
              Manual entries, Excel imports and OCR batches are stored in this
              browser. When the connection returns, Toplam syncs automatically.
              Keep this browser profile on the facility device so the queue remains
              available.
            </p>
          </div>
        </div>
      )}

      <section className="sync-section">
        <div className="card-heading">
          <div>
            <span className="card-kicker">On this device</span>
            <h2>Submission queue</h2>
          </div>
          <span className="card-note">
            {queue.length} item{queue.length === 1 ? '' : 's'}
          </span>
        </div>

        {queue.length ? (
          <div className="sync-queue-list">
            {queue.map((item) => {
              const needsAttention = item.status === 'needs_attention';
              return (
                <article
                  className={`sync-queue-item ${
                    needsAttention ? 'needs-attention' : ''
                  }`}
                  key={item.id}
                >
                  <span className="sync-queue-source">
                    {item.source === 'ocr_scan' ? (
                      <span className="sync-queue-icon"><CloudOff size={17} /></span>
                    ) : (
                      <span className="sync-queue-icon"><Database size={17} /></span>
                    )}
                  </span>
                  <div className="sync-queue-main">
                    <div className="sync-queue-title">
                      <strong>{item.payload.patient.fullName}</strong>
                      <span>{sourceLabels[item.source] ?? titleCase(item.source)}</span>
                    </div>
                    <div className="sync-queue-meta">
                      <span>{item.payload.patient.hospitalNumber}</span>
                      <span>{item.payload.encounter.encounterDate}</span>
                      <span>
                        {item.payload.diagnoses.map((diagnosis) => diagnosis.icd11Code).join(', ')}
                      </span>
                      <span>Queued {formatShortDate(item.createdAt)}</span>
                    </div>
                    {needsAttention && item.lastError && (
                      <div className="sync-error-box">
                        <AlertTriangle size={14} />
                        <span>{item.lastError}</span>
                      </div>
                    )}
                  </div>
                  <div className="sync-queue-side">
                    <span
                      className={`sync-state-pill ${
                        needsAttention ? 'is-attention' : 'is-pending'
                      }`}
                    >
                      {needsAttention ? 'Needs attention' : 'Pending'}
                    </span>
                    <div className="sync-queue-actions">
                      {needsAttention && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-xs"
                          onClick={() => onRetry(item.id)}
                        >
                          <RotateCcw size={13} />
                          Retry
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-ghost btn-xs btn-danger-text"
                        onClick={() => onDiscard(item.id)}
                      >
                        <Trash2 size={13} />
                        Discard
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="sync-empty">
            <span className="sync-empty-icon"><CheckCircle2 size={24} /></span>
            <h3>Everything on this device is synced</h3>
            <p>
              New encounters and batch imports will appear here if the facility
              loses connectivity.
            </p>
          </div>
        )}
      </section>

      <section className="sync-section">
        <div className="card-heading">
          <div>
            <span className="card-kicker">Facility server</span>
            <h2>Recent sync receipts</h2>
          </div>
        </div>
        {overview?.recentSyncs.length ? (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Received</th>
                  <th>Channel</th>
                  <th>Records</th>
                  <th>Accepted</th>
                  <th>Rejected</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {overview.recentSyncs.map((batch) => (
                  <tr key={batch.id}>
                    <td>{formatShortDate(batch.receivedAt)}</td>
                    <td>{sourceLabels[batch.source] ?? titleCase(batch.source)}</td>
                    <td>{batch.recordCount}</td>
                    <td>{batch.acceptedCount}</td>
                    <td>{batch.rejectedCount}</td>
                    <td>
                      <span
                        className={`batch-status ${
                          batch.status === 'completed' ? 'is-good' : 'is-partial'
                        }`}
                      >
                        {titleCase(batch.status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="chart-empty">No sync receipts yet.</div>
        )}
      </section>

      <div className="sync-guarantee">
        <ShieldCheck size={18} />
        <div>
          <strong>How disconnected hospitals are protected</strong>
          <p>
            Patient identifiers queue only on the facility device. The server
            writes the full record into the facility database and increments the
            aggregate plane separately. A retried submission carries the same ID,
            so it is acknowledged once and never double-counted.
          </p>
        </div>
      </div>
    </div>
  );
}
