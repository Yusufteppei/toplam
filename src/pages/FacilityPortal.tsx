import {
  Building2,
  ChevronRight,
  CloudOff,
  LayoutDashboard,
  Loader2,
  RefreshCw,
  ShieldCheck,
  UploadCloud,
  UserPlus,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Brand } from '../components/Brand';
import { SearchableSelect } from '../components/SearchableSelect';
import { ThemeToggle } from '../components/ThemeToggle';
import { ApiError, getFacilityOverview } from '../lib/api';
import {
  deleteQueueItems,
  flushQueue,
  listQueue,
  loadFacilitySnapshot,
  retryQueueItem,
  saveFacilitySnapshot,
} from '../lib/offline';
import type { FacilityOverview, MetaResponse, QueueItem } from '../types';
import { FacilityOverviewPanel } from './facility/FacilityOverviewPanel';
import { ImportStudioPanel } from './facility/ImportStudioPanel';
import { NewEncounterPanel } from './facility/NewEncounterPanel';
import { PatientRecordsPanel } from './facility/PatientRecordsPanel';
import { SyncCentrePanel } from './facility/SyncCentrePanel';

type FacilityTab = 'overview' | 'records' | 'record' | 'import' | 'sync';

interface FacilityPortalProps {
  meta: MetaResponse | null;
  loadingMeta: boolean;
  onNavigate: (path: string) => void;
  onRetryMeta: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

interface ToastState {
  message: string;
  tone: 'success' | 'info' | 'error';
}

const tabTitles: Record<FacilityTab, string> = {
  overview: 'Facility overview',
  records: 'Patient register',
  record: 'Record encounter',
  import: 'Bulk & OCR import',
  sync: 'Sync Centre',
};

export function FacilityPortal({
  meta,
  loadingMeta,
  onNavigate,
  onRetryMeta,
  theme,
  onToggleTheme,
}: FacilityPortalProps) {
  const [facilityId, setFacilityId] = useState(
    () => window.localStorage.getItem('toplam:selectedFacility') ?? '',
  );
  const [tab, setTab] = useState<FacilityTab>('overview');
  const [overview, setOverview] = useState<FacilityOverview | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [snapshotAt, setSnapshotAt] = useState<string | null>(null);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [online, setOnline] = useState(navigator.onLine);
  const [syncing, setSyncing] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);

  const facility = useMemo(
    () => meta?.facilities.find((item) => item.id === facilityId) ?? null,
    [meta, facilityId],
  );

  useEffect(() => {
    if (!meta?.facilities.length) return;
    if (!facilityId || !meta.facilities.some((item) => item.id === facilityId)) {
      const fallback = meta.facilities.find((item) => item.id === 'fac_luth')?.id
        ?? meta.facilities[0].id;
      setFacilityId(fallback);
      window.localStorage.setItem('toplam:selectedFacility', fallback);
    }
  }, [meta, facilityId]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const notify = useCallback((notice: ToastState) => {
    setToast(notice);
  }, []);

  const refreshQueue = useCallback(async () => {
    if (!facilityId) {
      setQueue([]);
      return;
    }
    try {
      setQueue(await listQueue(facilityId));
    } catch {
      setQueue([]);
    }
  }, [facilityId]);

  const refreshOverview = useCallback(async () => {
    if (!facilityId) return;
    setOverviewLoading(true);
    try {
      const next = await getFacilityOverview(facilityId);
      setOverview(next);
      setSnapshotAt(null);
      saveFacilitySnapshot(next).catch(() => undefined);
    } catch {
      const snapshot = await loadFacilitySnapshot(facilityId).catch(() => null);
      if (snapshot) {
        setOverview(snapshot.value);
        setSnapshotAt(snapshot.savedAt);
      }
    } finally {
      setOverviewLoading(false);
    }
  }, [facilityId]);

  useEffect(() => {
    if (!facilityId) return;
    setTab('overview');
    setOverview(null);
    setSnapshotAt(null);
    void refreshQueue();
    void refreshOverview();
  }, [facilityId, refreshQueue, refreshOverview]);

  const runSync = useCallback(
    async (silent = false) => {
      if (!facilityId || syncing) return;
      setSyncing(true);
      try {
        const result = await flushQueue(facilityId);
        await refreshQueue();
        await refreshOverview();
        if (silent && result.accepted === 0 && result.rejected === 0) return;
        if (result.skippedOffline) {
          notify({
            message: 'Still offline. Queued records remain safe on this device.',
            tone: 'info',
          });
        } else if (result.accepted + result.rejected === 0) {
          notify({
            message: 'Everything is already in sync.',
            tone: 'success',
          });
        } else if (result.rejected > 0) {
          notify({
            message: `${result.accepted} synced. ${result.rejected} need attention in the queue.`,
            tone: 'error',
          });
        } else {
          notify({
            message: `${result.accepted} queued record${result.accepted === 1 ? '' : 's'} synced and aggregated.`,
            tone: 'success',
          });
        }
      } catch (syncError) {
        if (!silent) {
          notify({
            message:
              syncError instanceof ApiError
                ? syncError.message
                : 'Sync could not complete. Records remain queued on this device.',
            tone: 'error',
          });
        }
      } finally {
        setSyncing(false);
      }
    },
    [facilityId, syncing, refreshQueue, refreshOverview, notify],
  );

  useEffect(() => {
    const handleOnline = () => {
      setOnline(true);
      window.setTimeout(() => void runSync(true), 150);
    };
    const handleOffline = () => setOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [runSync]);

  const pendingCount = queue.filter((item) => item.status === 'pending').length;
  const attentionCount = queue.filter(
    (item) => item.status === 'needs_attention',
  ).length;

  const handleRetry = async (id: string) => {
    await retryQueueItem(id);
    await refreshQueue();
    notify({
      message: online
        ? 'Record marked for retry. Syncing now…'
        : 'Record marked for retry. It will sync when the connection returns.',
      tone: 'info',
    });
    if (online) window.setTimeout(() => void runSync(true), 120);
  };

  const handleDiscard = async (id: string) => {
    const confirmed = window.confirm(
      'Discard this queued record from this device? This cannot be undone.',
    );
    if (!confirmed) return;
    await deleteQueueItems([id]);
    await refreshQueue();
    notify({
      message: 'Queued record discarded from this device.',
      tone: 'info',
    });
  };

  const handleSaved = (notice: ToastState) => {
    notify(notice);
    void refreshQueue();
    void refreshOverview();
  };

  if (loadingMeta && !meta) {
    return (
      <div className="portal-loading-screen">
        <Brand />
        <ThemeToggle
          theme={theme}
          onToggle={onToggleTheme}
          compact
          className="floating-theme-toggle"
        />
        <Loader2 size={24} className="spin" />
        <span>Opening facility workspace…</span>
      </div>
    );
  }

  if (!meta || !facility) {
    return (
      <div className="portal-error-screen">
        <Brand onClick={() => onNavigate('/')} />
        <ThemeToggle
          theme={theme}
          onToggle={onToggleTheme}
          compact
          className="floating-theme-toggle"
        />
        <span className="empty-panel-icon"><WifiOff size={23} /></span>
        <h1>Facility portal is unavailable</h1>
        <p>
          The facility registry could not be loaded. Check the connection to the
          local server, then open the workspace again.
        </p>
        <div className="portal-error-actions">
          <button type="button" className="btn btn-primary btn-sm" onClick={onRetryMeta}>
            <RefreshCw size={15} />
            Try again
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('/')}>
            Back to home
          </button>
        </div>
      </div>
    );
  }

  const navItems: Array<{
    id: FacilityTab;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: string;
  }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'records', label: 'Patient records', icon: Users },
    { id: 'record', label: 'New encounter', icon: UserPlus },
    { id: 'import', label: 'Bulk & OCR import', icon: UploadCloud },
    {
      id: 'sync',
      label: 'Sync Centre',
      icon: RefreshCw,
      badge:
        attentionCount > 0
          ? `${attentionCount}`
          : pendingCount > 0
            ? `${pendingCount}`
            : undefined,
    },
  ];

  const facilityOptions = meta.facilities.map((item) => ({
    value: item.id,
    label: item.name,
    badge: item.code,
    description: `${item.lgaName}, ${item.stateName}`,
  }));

  return (
    <div className="portal-layout facility-layout">
      <aside className="portal-sidebar facility-sidebar">
        <div className="sidebar-brand">
          <Brand role="Facility" light onClick={() => onNavigate('/')} />
        </div>

        <div className="facility-switcher">
          <div className="facility-switcher-label">
            <span>Active facility</span>
            <small>Demo switcher</small>
          </div>
          <SearchableSelect
            value={facilityId}
            onChange={(value) => {
              setFacilityId(value);
              window.localStorage.setItem('toplam:selectedFacility', value);
            }}
            options={facilityOptions}
            placeholder="Choose a facility"
            searchPlaceholder="Search hospitals…"
            compact
          />
          <p>In production, sign-in binds each account to one institution.</p>
        </div>

        <div className="sidebar-section-label">Hospital workspace</div>
        <nav className="sidebar-nav" aria-label="Facility navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                type="button"
                key={item.id}
                className={`sidebar-link sidebar-link--button ${
                  tab === item.id ? 'is-active' : ''
                }`}
                onClick={() => setTab(item.id)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
                {item.badge && (
                  <span
                    className={`sidebar-badge ${
                      item.id === 'sync' && attentionCount > 0
                        ? 'sidebar-badge--warn'
                        : ''
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-privacy-card sidebar-privacy-card--facility">
          <span className="sidebar-privacy-icon"><ShieldCheck size={18} /></span>
          <div>
            <strong>Two-plane privacy</strong>
            <p>Patient records stay here; government sees aggregate cells only.</p>
          </div>
        </div>

        <div className="sidebar-bottom">
          <button
            type="button"
            className="sidebar-switch"
            onClick={() => onNavigate('/admin')}
          >
            <Building2 size={17} />
            <span>
              Government view
              <small>De-identified national dashboard</small>
            </span>
            <ChevronRight size={15} />
          </button>
        </div>
      </aside>

      <main className="portal-main facility-main">
        <header className="portal-topbar facility-topbar">
          <div>
            <div className="breadcrumb">
              Facility portal <ChevronRight size={13} /> {facility.code}
            </div>
            <h1>{tabTitles[tab]}</h1>
            <p className="topbar-subtitle">
              {facility.name} · {facility.stateName}
            </p>
          </div>
          <div className="topbar-actions">
            <ThemeToggle theme={theme} onToggle={onToggleTheme} compact />
            <span className={`connection-status ${online ? 'is-online' : 'is-offline'}`}>
              {online ? <Wifi size={14} /> : <WifiOff size={14} />}
              {online ? 'Connected' : 'Offline'}
            </span>
            {pendingCount > 0 && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => void runSync()}
                disabled={syncing || !online}
              >
                {syncing ? (
                  <Loader2 size={15} className="spin" />
                ) : (
                  <RefreshCw size={15} />
                )}
                Sync {pendingCount}
              </button>
            )}
          </div>
        </header>

        {overviewLoading && tab === 'overview' && !overview && (
          <div className="overview-loading">
            <Loader2 size={22} className="spin" />
            <span>Loading facility summary…</span>
          </div>
        )}

        {tab === 'overview' && (
          <FacilityOverviewPanel
            facility={facility}
            overview={overview}
            pendingCount={pendingCount}
            attentionCount={attentionCount}
            queue={queue}
            online={online}
            snapshotAt={snapshotAt}
            onGoTab={(nextTab) => setTab(nextTab)}
          />
        )}

        {tab === 'records' && (
          <PatientRecordsPanel
            facility={facility}
            onNewEncounter={() => setTab('record')}
          />
        )}

        {tab === 'record' && (
          <NewEncounterPanel
            facility={facility}
            meta={meta}
            online={online}
            onSaved={handleSaved}
            onGoSync={() => setTab('sync')}
          />
        )}

        {tab === 'import' && (
          <ImportStudioPanel
            facility={facility}
            meta={meta}
            online={online}
            onCommitted={handleSaved}
            onGoSync={() => setTab('sync')}
          />
        )}

        {tab === 'sync' && (
          <SyncCentrePanel
            queue={queue}
            overview={overview}
            online={online}
            syncing={syncing}
            onSync={() => void runSync()}
            onRetry={(id) => void handleRetry(id)}
            onDiscard={(id) => void handleDiscard(id)}
          />
        )}
      </main>

      {toast && (
        <div className={`app-toast app-toast--${toast.tone}`} role="status">
          <span className="app-toast-icon">
            {toast.tone === 'success' ? (
              <ShieldCheck size={18} />
            ) : toast.tone === 'error' ? (
              <CloudOff size={18} />
            ) : (
              <WifiOff size={18} />
            )}
          </span>
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
          >
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
