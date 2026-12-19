import {
  ArrowDownToLine,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Building2,
  CheckCircle2,
  ChevronRight,
  Database,
  Download,
  FileJson,
  Filter,
  HeartPulse,
  Layers3,
  LockKeyhole,
  MapPinned,
  Pill,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useEffect, useMemo, useState } from 'react';
import { Brand } from '../components/Brand';
import { SearchableSelect } from '../components/SearchableSelect';
import { ThemeToggle } from '../components/ThemeToggle';
import {
  adminExportUrl,
  ApiError,
  getAdminContextCorrelations,
  getAdminOverview,
  getAdminPrescriptionIntelligence,
  type AdminQuery,
} from '../lib/api';
import {
  formatDate,
  formatMonth,
  formatNumber,
  formatPercent,
} from '../lib/format';
import { getLgaChoices } from '../lib/locations';
import type {
  AdminContextCorrelations,
  AdminOverview,
  AdminPrescriptionIntelligence,
  MetaResponse,
  Sex,
} from '../types';

interface AdminDashboardProps {
  meta: MetaResponse | null;
  onNavigate: (path: string) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

const compact = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

const SEX_COLORS: Record<string, string> = {
  female: 'var(--sex-female)',
  male: 'var(--sex-male)',
  other: 'var(--sex-other)',
  unknown: 'var(--sex-unknown)',
};

const SEX_LABELS: Record<string, string> = {
  female: 'Female',
  male: 'Male',
  other: 'Other',
  unknown: 'Unknown',
};

function ChartTooltip({
  active,
  payload,
  label,
  labelFormatter,
  valueLabel = 'cases',
}: {
  active?: boolean;
  payload?: Array<{ value: number | null; payload?: Record<string, unknown> }>;
  label?: string;
  labelFormatter?: (label: string, payload?: Record<string, unknown>) => string;
  valueLabel?: string;
}) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  const row = item.payload ?? {};
  const displayLabel = labelFormatter?.(String(label ?? ''), row) ?? String(label ?? '');
  return (
    <div className="chart-tooltip">
      <span>{displayLabel}</span>
      {item.value === null || item.value === undefined ? (
        <strong>Suppressed (&lt;5)</strong>
      ) : (
        <strong>
          {formatNumber(item.value)} {valueLabel}
        </strong>
      )}
    </div>
  );
}

function SkeletonCard({ tall = false }: { tall?: boolean }) {
  return (
    <div className={`chart-card skeleton-card ${tall ? 'is-tall' : ''}`}>
      <div className="skeleton-line skeleton-line--short" />
      <div className="skeleton-line" />
      <div className="skeleton-block" />
    </div>
  );
}

export function AdminDashboard({
  meta,
  onNavigate,
  theme,
  onToggleTheme,
}: AdminDashboardProps) {
  const [months, setMonths] = useState(12);
  const [stateCode, setStateCode] = useState('');
  const [lgaCode, setLgaCode] = useState('');
  const [diseaseCode, setDiseaseCode] = useState('');
  const [sex, setSex] = useState('');
  const [ageBand, setAgeBand] = useState('');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [reloadToken, setReloadToken] = useState(0);
  const [contextData, setContextData] = useState<AdminContextCorrelations | null>(
    null,
  );
  const [contextLoading, setContextLoading] = useState(true);
  const [contextError, setContextError] = useState('');
  const [contextQuestion, setContextQuestion] = useState('last_exercise');
  const [prescriptionData, setPrescriptionData] =
    useState<AdminPrescriptionIntelligence | null>(null);
  const [prescriptionLoading, setPrescriptionLoading] = useState(true);
  const [prescriptionError, setPrescriptionError] = useState('');
  const [prescriptionSelection, setPrescriptionSelection] = useState<{
    diseaseCode: string;
    medicationCode: string;
  } | null>(null);

  const query = useMemo<AdminQuery>(
    () => ({
      months,
      stateCode: stateCode || undefined,
      lgaCode: lgaCode || undefined,
      diseaseCode: diseaseCode || undefined,
      sex: sex || undefined,
      ageBand: ageBand || undefined,
    }),
    [months, stateCode, lgaCode, diseaseCode, sex, ageBand],
  );

  useEffect(() => {
    let cancelled = false;
    setError('');
    if (overview) setRefreshing(true);
    else setLoading(true);
    getAdminOverview(query)
      .then((result) => {
        if (cancelled) return;
        setOverview(result);
      })
      .catch((requestError: unknown) => {
        if (cancelled) return;
        setError(
          requestError instanceof ApiError
            ? requestError.message
            : 'The aggregate view could not be loaded.',
        );
      })
      .finally(() => {
        if (cancelled) return;
        setLoading(false);
        setRefreshing(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query, reloadToken]);

  useEffect(() => {
    let cancelled = false;
    setContextLoading(true);
    setContextError('');
    getAdminContextCorrelations({
      months,
      diseaseCode: diseaseCode || undefined,
    })
      .then((result) => {
        if (cancelled) return;
        setContextData(result);
      })
      .catch((requestError: unknown) => {
        if (cancelled) return;
        setContextError(
          requestError instanceof ApiError
            ? requestError.message
            : 'Context signals could not be loaded.',
        );
      })
      .finally(() => {
        if (!cancelled) setContextLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [months, diseaseCode, reloadToken]);

  useEffect(() => {
    setPrescriptionSelection(null);
  }, [months, diseaseCode]);

  useEffect(() => {
    let cancelled = false;
    setPrescriptionLoading(true);
    setPrescriptionError('');
    getAdminPrescriptionIntelligence({
      months,
      diseaseCode: diseaseCode || prescriptionSelection?.diseaseCode,
      medicationCode: prescriptionSelection?.medicationCode,
    })
      .then((result) => {
        if (cancelled) return;
        setPrescriptionData(result);
      })
      .catch((requestError: unknown) => {
        if (cancelled) return;
        setPrescriptionError(
          requestError instanceof ApiError
            ? requestError.message
            : 'Prescription signals could not be loaded.',
        );
      })
      .finally(() => {
        if (!cancelled) setPrescriptionLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [months, diseaseCode, prescriptionSelection, reloadToken]);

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
    () =>
      stateCode
        ? getLgaChoices(stateCode).map((item) => ({
            value: item.value,
            label: item.label,
          }))
        : [],
    [stateCode],
  );

  const diseaseOptions = useMemo(
    () =>
      (meta?.icd11 ?? []).map((entry) => ({
        value: entry.code,
        label: entry.shortTitle,
        badge: entry.code,
        description: entry.title,
        keywords: entry.synonyms,
      })),
    [meta],
  );

  const diseaseShortNames = useMemo(
    () => new Map((meta?.icd11 ?? []).map((entry) => [entry.code, entry.shortTitle])),
    [meta],
  );

  const activeFilterCount = [stateCode, lgaCode, diseaseCode, sex, ageBand].filter(Boolean).length;
  const hasData = Boolean(overview && overview.summary.totalCases > 0);

  const resetFilters = () => {
    setMonths(12);
    setStateCode('');
    setLgaCode('');
    setDiseaseCode('');
    setSex('');
    setAgeBand('');
  };

  const diseaseChartData = useMemo(
    () =>
      (overview?.topDiseases ?? []).map((item) => ({
        ...item,
        label: diseaseShortNames.get(item.code) ?? item.title,
      })),
    [overview, diseaseShortNames],
  );

  const sexChartData = useMemo(
    () =>
      (overview?.sexSplit ?? []).filter(
        (item): item is typeof item & { cases: number } => item.cases !== null,
      ),
    [overview],
  );

  const exportQuery = query;
  const exportUrl = adminExportUrl(exportQuery, 'csv');
  const jsonExportUrl = adminExportUrl(exportQuery, 'json');
  const contextQuestionMeta = contextData?.questions.find(
    (question) => question.key === contextQuestion,
  );
  const contextDistribution =
    diseaseCode && contextData?.selectedDisease
      ? contextData.selectedDisease.questions[contextQuestion] ?? {
          answers: [],
          safeTotal: 0,
          suppressedAnswers: 0,
        }
      : {
          answers: contextQuestionMeta?.answers ?? [],
          safeTotal: contextQuestionMeta?.safeTotal ?? 0,
          suppressedAnswers: contextQuestionMeta?.suppressedAnswers ?? 0,
        };

  return (
    <div className="portal-layout admin-layout">
      <aside className="portal-sidebar">
        <div className="sidebar-brand">
          <Brand role="Government" light onClick={() => onNavigate('/')} />
        </div>

        <div className="sidebar-section-label">National view</div>
        <nav className="sidebar-nav" aria-label="Dashboard navigation">
          <a href="#overview" className="sidebar-link is-active">
            <BarChart3 size={17} />
            Overview
          </a>
          <a href="#disease-burden" className="sidebar-link">
            <Layers3 size={17} />
            Disease burden
          </a>
          <a href="#prescriptions" className="sidebar-link">
            <Pill size={17} />
            Prescriptions
          </a>
          <a href="#geography" className="sidebar-link">
            <MapPinned size={17} />
            Geography
          </a>
          <a href="#demographics" className="sidebar-link">
            <Users size={17} />
            Age & sex
          </a>
          <a href="#context-signals" className="sidebar-link">
            <HeartPulse size={17} />
            Context signals
          </a>
          <a href="#exports" className="sidebar-link">
            <Database size={17} />
            Analysis exports
          </a>
        </nav>

        <div className="sidebar-privacy-card">
          <span className="sidebar-privacy-icon"><ShieldCheck size={18} /></span>
          <div>
            <strong>Aggregate-only plane</strong>
            <p>Patient records are not present in this database.</p>
          </div>
          <span className="threshold-tag">k ≥ {overview?.meta.privacyThreshold ?? 5}</span>
        </div>

        <div className="sidebar-bottom">
          <button
            type="button"
            className="sidebar-switch"
            onClick={() => onNavigate('/facility')}
          >
            <Building2 size={17} />
            <span>
              Facility portal
              <small>Hospital-side workspace</small>
            </span>
            <ChevronRight size={15} />
          </button>
        </div>
      </aside>

      <main className="portal-main" id="overview">
        <header className="portal-topbar">
          <div>
            <div className="breadcrumb">
              Government <ChevronRight size={13} /> National surveillance
            </div>
            <h1>National disease picture</h1>
            <p className="topbar-subtitle">
              De-identified, facility-contributed counts unified to ICD-11.
              {overview && (
                <> Showing <strong>{formatMonth(overview.meta.periodStart)}</strong> to{' '}
                <strong>{formatMonth(overview.meta.periodEnd)}</strong>.</>
              )}
            </p>
          </div>
          <div className="topbar-actions">
            <ThemeToggle theme={theme} onToggle={onToggleTheme} compact />
            <span className="demo-badge">Synthetic demo data</span>
            <a
              className="btn btn-primary btn-sm"
              href={exportUrl}
              download
              title="Download de-identified aggregate rows as CSV"
            >
              <Download size={15} />
              Export CSV
            </a>
          </div>
        </header>

        <section className="filter-panel" aria-label="Dashboard filters">
          <div className="filter-panel-head">
            <div>
              <span className="filter-icon"><SlidersHorizontal size={16} /></span>
              <div>
                <strong>Focus the picture</strong>
                <span>Every filter runs on suppressed aggregate cells.</span>
              </div>
            </div>
            <div className="filter-head-actions">
              {activeFilterCount > 0 && (
                <span className="active-filter-count">
                  {activeFilterCount} active filter{activeFilterCount === 1 ? '' : 's'}
                </span>
              )}
              <button
                type="button"
                className="btn btn-ghost btn-xs"
                onClick={resetFilters}
                disabled={activeFilterCount === 0 && months === 12}
              >
                <RotateCcw size={14} />
                Reset
              </button>
            </div>
          </div>
          <div className="filter-grid">
            <SearchableSelect
              label="Period"
              value={String(months)}
              onChange={(value) => setMonths(Number(value))}
              options={[
                { value: '3', label: 'Last 3 months' },
                { value: '6', label: 'Last 6 months' },
                { value: '12', label: 'Last 12 months' },
              ]}
            />
            <SearchableSelect
              label="State"
              value={stateCode}
              onChange={(value) => {
                setStateCode(value);
                setLgaCode('');
              }}
              options={stateOptions}
              placeholder="All states"
              searchPlaceholder="Search states…"
              clearable
            />
            <SearchableSelect
              label="Local government"
              value={lgaCode}
              onChange={setLgaCode}
              options={lgaOptions}
              placeholder={stateCode ? 'All LGAs' : 'Choose a state first'}
              searchPlaceholder="Search LGAs…"
              disabled={!stateCode}
              clearable
            />
            <SearchableSelect
              label="Disease"
              value={diseaseCode}
              onChange={setDiseaseCode}
              options={diseaseOptions}
              placeholder="All diseases"
              searchPlaceholder="Search ICD-11 or local term…"
              clearable
            />
            <SearchableSelect
              label="Age band"
              value={ageBand}
              onChange={setAgeBand}
              options={[
                { value: '0-4', label: '0–4 years' },
                { value: '5-9', label: '5–9 years' },
                { value: '10-17', label: '10–17 years' },
                { value: '18-29', label: '18–29 years' },
                { value: '30-44', label: '30–44 years' },
                { value: '45-59', label: '45–59 years' },
                { value: '60+', label: '60+ years' },
              ]}
              placeholder="All ages"
              clearable
            />
            <SearchableSelect
              label="Sex"
              value={sex}
              onChange={setSex}
              options={[
                { value: 'female', label: 'Female' },
                { value: 'male', label: 'Male' },
                { value: 'other', label: 'Other' },
                { value: 'unknown', label: 'Unknown' },
              ]}
              placeholder="All sexes"
              clearable
            />
          </div>
        </section>

        <div className="privacy-ribbon">
          <span className="privacy-ribbon-icon"><LockKeyhole size={17} /></span>
          <p>
            <strong>Aggregate-only view.</strong> No patient identifiers are present.
            Cells below <strong>k={overview?.meta.privacyThreshold ?? 5}</strong> are withheld
            before this response is built.
          </p>
          {overview && (
            <span className="ribbon-count">
              {formatNumber(overview.summary.suppressedCells)} cells withheld
            </span>
          )}
          {refreshing && (
            <span className="refreshing-indicator">
              <RefreshCw size={13} className="spin" />
              Updating
            </span>
          )}
        </div>

        {error && (
          <div className="inline-error">
            <div>
              <strong>Could not load the aggregate view</strong>
              <p>{error}</p>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setReloadToken((value) => value + 1)}
            >
              <RefreshCw size={14} />
              Try again
            </button>
          </div>
        )}

        {loading && !overview ? (
          <>
            <div className="kpi-grid">
              {Array.from({ length: 4 }).map((_, index) => (
                <div className="kpi-card skeleton-card" key={index}>
                  <div className="skeleton-line skeleton-line--short" />
                  <div className="skeleton-line skeleton-line--value" />
                  <div className="skeleton-line" />
                </div>
              ))}
            </div>
            <div className="admin-chart-grid">
              <SkeletonCard tall />
              <SkeletonCard />
              <SkeletonCard />
            </div>
          </>
        ) : overview ? (
          <>
            <section className="kpi-grid" aria-label="Summary metrics">
              <article className="kpi-card kpi-card--primary">
                <div className="kpi-top">
                  <span className="kpi-icon"><BarChart3 size={18} /></span>
                  <span className="kpi-trend kpi-trend--neutral">Published cells</span>
                </div>
                <strong className="kpi-value">{formatNumber(overview.summary.totalCases)}</strong>
                <span className="kpi-label">Reported cases</span>
                <p className="kpi-footnote">
                  Matching encounters in the selected period
                </p>
              </article>
              <article className="kpi-card">
                <div className="kpi-top">
                  <span className="kpi-icon kpi-icon--sand"><Building2 size={18} /></span>
                  <span className="kpi-trend kpi-trend--good">
                    <CheckCircle2 size={13} /> Reporting
                  </span>
                </div>
                <strong className="kpi-value">
                  {formatNumber(overview.summary.facilitiesReporting)}
                </strong>
                <span className="kpi-label">Facilities in view</span>
                <p className="kpi-footnote">
                  Across {overview.summary.statesReporting} states
                </p>
              </article>
              <article className="kpi-card">
                <div className="kpi-top">
                  <span className="kpi-icon kpi-icon--blue"><MapPinned size={18} /></span>
                  <span className="kpi-trend kpi-trend--neutral">Geography</span>
                </div>
                <strong className="kpi-value">
                  {formatNumber(overview.summary.lgasReporting)}
                </strong>
                <span className="kpi-label">LGAs with safe signal</span>
                <p className="kpi-footnote">Only cells meeting k=5 included</p>
              </article>
              <article className="kpi-card">
                <div className="kpi-top">
                  <span className="kpi-icon kpi-icon--clay"><ShieldCheck size={18} /></span>
                  <span className="kpi-trend kpi-trend--neutral">Privacy</span>
                </div>
                <strong className="kpi-value">
                  {formatNumber(overview.summary.suppressedCells)}
                </strong>
                <span className="kpi-label">Suppressed cells</span>
                <p className="kpi-footnote">
                  Cell counts under {overview.meta.privacyThreshold} withheld
                </p>
              </article>
            </section>

            {!hasData ? (
              <div className="empty-panel">
                <span className="empty-panel-icon"><Filter size={22} /></span>
                <h2>No publishable cells under these filters</h2>
                <p>
                  The matching counts are either empty or below the minimum cell
                  threshold of {overview.meta.privacyThreshold}. Broaden the filters
                  or choose a wider period.
                </p>
                <button type="button" className="btn btn-secondary btn-sm" onClick={resetFilters}>
                  <RotateCcw size={14} />
                  Reset filters
                </button>
              </div>
            ) : (
              <>
                <section className="admin-chart-grid">
                  <article className="chart-card chart-card--wide" id="disease-burden">
                    <div className="card-heading">
                      <div>
                        <span className="card-kicker">Disease popularity</span>
                        <h2>What is being reported most</h2>
                      </div>
                      <span className="card-note">Click a bar to focus</span>
                    </div>
                    <div className="chart-wrap chart-wrap--disease">
                      {diseaseChartData.length ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={diseaseChartData}
                            layout="vertical"
                            margin={{ top: 4, right: 34, bottom: 2, left: 0 }}
                          >
                            <CartesianGrid
                              strokeDasharray="3 3"
                              horizontal={false}
                              stroke="var(--chart-grid)"
                            />
                            <XAxis type="number" hide />
                            <YAxis
                              type="category"
                              dataKey="label"
                              width={140}
                              axisLine={false}
                              tickLine={false}
                              tick={{ fill: 'var(--chart-label)', fontSize: 12, fontWeight: 600 }}
                            />
                            <Tooltip
                              cursor={{ fill: 'rgba(23,107,76,.055)' }}
                              content={({ active, payload }) => (
                                <ChartTooltip
                                  active={active}
                                  payload={payload as never}
                                  label={String(payload?.[0]?.payload?.title ?? '')}
                                />
                              )}
                            />
                            <Bar
                              dataKey="cases"
                              radius={[0, 7, 7, 0]}
                              barSize={18}
                              cursor="pointer"
                              onClick={(entry: unknown) => {
                                const code = (entry as { code?: string })?.code;
                                if (code) setDiseaseCode(code);
                              }}
                            >
                              {diseaseChartData.map((entry, index) => (
                                <Cell
                                  key={entry.code}
                                  fill={
                                    diseaseCode === entry.code
                                      ? 'var(--chart-bar-selected)'
                                      : index === 0
                                        ? 'var(--chart-bar-1)'
                                        : index === 1
                                          ? 'var(--chart-bar-2)'
                                          : index === 2
                                            ? 'var(--chart-bar-3)'
                                            : 'var(--chart-bar-4)'
                                  }
                                />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="chart-empty">No disease cells meet k=5.</div>
                      )}
                    </div>
                    <div className="card-footer-note">
                      <LockKeyhole size={13} />
                      Diseases with fewer than 5 cases in this view are withheld.
                    </div>
                  </article>

                  <article className="chart-card chart-card--trend">
                    <div className="card-heading">
                      <div>
                        <span className="card-kicker">12-month signal</span>
                        <h2>Reported cases over time</h2>
                      </div>
                      <span className="card-note">Monthly</span>
                    </div>
                    <div className="chart-wrap chart-wrap--trend">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart
                          data={overview.monthlyTrend}
                          margin={{ top: 10, right: 10, bottom: 0, left: -24 }}
                        >
                          <defs>
                            <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="var(--chart-primary)" stopOpacity={0.28} />
                              <stop offset="100%" stopColor="var(--chart-primary)" stopOpacity={0.01} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            vertical={false}
                            stroke="var(--chart-grid)"
                          />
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
                            tickFormatter={(value) => compact.format(Number(value))}
                          />
                          <Tooltip
                            content={({ active, payload, label }) => (
                              <ChartTooltip
                                active={active}
                                payload={payload as never}
                                label={String(label ?? '')}
                              />
                            )}
                          />
                          <Area
                            type="monotone"
                            dataKey="cases"
                            stroke="var(--chart-primary)"
                            strokeWidth={2.5}
                            fill="url(#trendFill)"
                            connectNulls={false}
                            dot={{ r: 3, fill: 'var(--chart-primary)', strokeWidth: 0 }}
                            activeDot={{ r: 5, fill: '#e79a62', stroke: '#fff', strokeWidth: 2 }}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="card-footer-note">
                      <span className="legend-gap" />
                      A gap means the monthly count was below the privacy threshold.
                    </div>
                  </article>

                  <article className="chart-card chart-card--state" id="geography">
                    <div className="card-heading">
                      <div>
                        <span className="card-kicker">Where cases are reported</span>
                        <h2>Burden by state</h2>
                      </div>
                      <span className="card-note">Click to focus</span>
                    </div>
                    <div className="chart-wrap chart-wrap--state">
                      {overview.byState.length ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={overview.byState}
                            layout="vertical"
                            margin={{ top: 2, right: 34, bottom: 0, left: 0 }}
                          >
                            <CartesianGrid
                              strokeDasharray="3 3"
                              horizontal={false}
                              stroke="var(--chart-grid)"
                            />
                            <XAxis type="number" hide />
                            <YAxis
                              type="category"
                              dataKey="stateName"
                              width={92}
                              axisLine={false}
                              tickLine={false}
                              tick={{ fill: 'var(--chart-label)', fontSize: 12, fontWeight: 600 }}
                            />
                            <Tooltip
                              cursor={{ fill: 'rgba(231,154,98,.08)' }}
                              content={({ active, payload }) => (
                                <ChartTooltip
                                  active={active}
                                  payload={payload as never}
                                  label={`${payload?.[0]?.payload?.stateName ?? ''} · ${
                                    payload?.[0]?.payload?.lgasReporting ?? 0
                                  } LGAs reporting`}
                                />
                              )}
                            />
                            <Bar
                              dataKey="cases"
                              fill="var(--chart-secondary)"
                              radius={[0, 7, 7, 0]}
                              barSize={14}
                              cursor="pointer"
                              onClick={(entry: unknown) => {
                                const code = (entry as { stateCode?: string })?.stateCode;
                                if (code) {
                                  setStateCode(code);
                                  setLgaCode('');
                                }
                              }}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="chart-empty">No state cells meet k=5.</div>
                      )}
                    </div>
                  </article>

                  <article className="chart-card chart-card--age" id="demographics">
                    <div className="card-heading">
                      <div>
                        <span className="card-kicker">Age distribution</span>
                        <h2>Cases by age band</h2>
                      </div>
                      <span className="card-note">7 bands</span>
                    </div>
                    <div className="chart-wrap chart-wrap--age">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={overview.ageBands}
                          margin={{ top: 10, right: 6, bottom: 0, left: -24 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            vertical={false}
                            stroke="var(--chart-grid)"
                          />
                          <XAxis
                            dataKey="ageBand"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: 'var(--chart-muted)', fontSize: 11 }}
                          />
                          <YAxis
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: 'var(--chart-muted)', fontSize: 11 }}
                            tickFormatter={(value) => compact.format(Number(value))}
                          />
                          <Tooltip
                            cursor={{ fill: 'rgba(23,107,76,.055)' }}
                            content={({ active, payload, label }) => (
                              <ChartTooltip
                                active={active}
                                payload={payload as never}
                                label={`${label} years`}
                              />
                            )}
                          />
                          <Bar dataKey="cases" radius={[6, 6, 0, 0]} maxBarSize={35}>
                            {overview.ageBands.map((entry, index) => (
                              <Cell
                                key={entry.ageBand}
                                fill={
                                  entry.cases === null
                                    ? 'var(--chart-suppressed)'
                                    : [
                                        'var(--age-band-1)',
                                        'var(--age-band-2)',
                                        'var(--age-band-3)',
                                        'var(--age-band-4)',
                                        'var(--age-band-5)',
                                        'var(--age-band-6)',
                                        'var(--age-band-7)',
                                      ][index]
                                }
                              />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="card-footer-note">
                      <LockKeyhole size={13} />
                      Grey bars are suppressed when a band has fewer than 5 cases.
                    </div>
                  </article>

                  <article className="chart-card chart-card--sex">
                    <div className="card-heading">
                      <div>
                        <span className="card-kicker">Sex distribution</span>
                        <h2>Reported by sex</h2>
                      </div>
                    </div>
                    <div className="sex-chart-layout">
                      <div className="sex-donut">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={sexChartData}
                              dataKey="cases"
                              nameKey="sex"
                              innerRadius="63%"
                              outerRadius="86%"
                              paddingAngle={3}
                              stroke="none"
                            >
                              {sexChartData.map((entry) => (
                                <Cell
                                  key={entry.sex}
                                  fill={SEX_COLORS[entry.sex as Sex] ?? 'var(--sex-unknown)'}
                                />
                              ))}
                            </Pie>
                            <Tooltip
                              content={({ active, payload }) => (
                                <ChartTooltip
                                  active={active}
                                  payload={payload as never}
                                  label={SEX_LABELS[
                                    String(payload?.[0]?.payload?.sex ?? '')
                                  ]}
                                />
                              )}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="donut-center">
                          <strong>{compact.format(overview.summary.totalCases)}</strong>
                          <span>cases</span>
                        </div>
                      </div>
                      <div className="sex-legend">
                        {overview.sexSplit.map((item) => (
                          <div className="sex-legend-row" key={item.sex}>
                            <span
                              className="legend-dot"
                              style={{ background: SEX_COLORS[item.sex] }}
                            />
                            <span>{SEX_LABELS[item.sex]}</span>
                            {item.cases === null ? (
                              <em>&lt;5</em>
                            ) : (
                              <strong>
                                {formatPercent(
                                  overview.summary.totalCases
                                    ? item.cases / overview.summary.totalCases
                                    : 0,
                                )}
                              </strong>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </article>

                  <article className="chart-card chart-card--hotspots">
                    <div className="card-heading">
                      <div>
                        <span className="card-kicker">Local signals</span>
                        <h2>LGA hotspots</h2>
                      </div>
                      <MapPinned size={18} className="card-heading-icon" />
                    </div>
                    {overview.byLga.length ? (
                      <div className="hotspot-list">
                        {overview.byLga.slice(0, 7).map((item, index) => {
                          const max = overview.byLga[0]?.cases || 1;
                          return (
                            <button
                              type="button"
                              className="hotspot-row"
                              key={`${item.lgaCode}-${index}`}
                              onClick={() => {
                                if (item.stateName) {
                                  const state = meta?.states.find(
                                    (entry) => entry.name === item.stateName,
                                  );
                                  if (state) {
                                    setStateCode(state.id);
                                    setLgaCode(item.lgaCode);
                                  }
                                }
                              }}
                            >
                              <span className="hotspot-rank">{index + 1}</span>
                              <span className="hotspot-name">
                                <strong>{item.lgaName}</strong>
                                <small>{item.stateName}</small>
                              </span>
                              <span className="hotspot-track">
                                <span style={{ width: `${(item.cases / max) * 100}%` }} />
                              </span>
                              <strong className="hotspot-value">
                                {formatNumber(item.cases)}
                              </strong>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="chart-empty">No LGA cells meet k=5.</div>
                    )}
                  </article>

                  <article className="chart-card chart-card--signals">
                    <div className="card-heading">
                      <div>
                        <span className="card-kicker">High-volume pairs</span>
                        <h2>Where each signal concentrates</h2>
                      </div>
                      <span className="card-note">Disease × state</span>
                    </div>
                    {overview.signals.length ? (
                      <div className="signal-list">
                        {overview.signals.map((signal, index) => (
                          <div className="signal-row" key={`${signal.diseaseTitle}-${signal.stateName}-${index}`}>
                            <span className="signal-index">{String(index + 1).padStart(2, '0')}</span>
                            <div>
                              <strong>{signal.diseaseTitle}</strong>
                              <span>{signal.stateName} State</span>
                            </div>
                            <span className="signal-cases">
                              {formatNumber(signal.cases)}
                              <small>cases</small>
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="chart-empty">No disease–state pairs meet k=5.</div>
                    )}
                  </article>
                </section>

                <section className="context-signals-section" id="context-signals">
                  <div className="context-section-head">
                    <div>
                      <span className="eyebrow">Consented context</span>
                      <h2>Recent habits, activity and disease patterns</h2>
                      <p>
                        Doctors can record recent tobacco and alcohol use, last
                        exercise or sport, sleep, and—for consented adults—recent
                        sexual-health context. Government sees only suppressed
                        national patterns, never who answered what.
                      </p>
                    </div>
                    <span className="sensitive-privacy-badge">
                      <ShieldCheck size={15} />
                      National · quarterly · k≥{contextData?.meta.threshold ?? 10}
                    </span>
                  </div>

                  {contextLoading && !contextData ? (
                    <div className="context-loading-grid">
                      <div className="chart-card skeleton-card">
                        <div className="skeleton-line skeleton-line--short" />
                        <div className="skeleton-block" />
                      </div>
                      <div className="chart-card skeleton-card">
                        <div className="skeleton-line skeleton-line--short" />
                        <div className="skeleton-block" />
                      </div>
                    </div>
                  ) : contextError ? (
                    <div className="inline-error">
                      <div>
                        <strong>Context signals are unavailable</strong>
                        <p>{contextError}</p>
                      </div>
                    </div>
                  ) : contextData ? (
                    <>
                      <div className="context-layout">
                        <article className="context-signals-card">
                          <div className="card-heading">
                            <div>
                              <span className="card-kicker">Observed associations</span>
                              <h2>Patterns worth investigating</h2>
                            </div>
                            <span className="card-note">Unadjusted · not causal</span>
                          </div>
                          {contextData.signals.length ? (
                            <div className="context-signal-list">
                              {contextData.signals.slice(0, 7).map((signal, index) => (
                                <div
                                  className="context-signal-row"
                                  key={`${signal.diseaseCode}-${signal.questionKey}-${signal.answerKey}`}
                                >
                                  <span
                                    className={`context-direction ${
                                      signal.direction === 'higher'
                                        ? 'is-higher'
                                        : 'is-lower'
                                    }`}
                                  >
                                    {signal.direction === 'higher' ? (
                                      <ArrowUpRight size={14} />
                                    ) : (
                                      <ArrowDownRight size={14} />
                                    )}
                                    {signal.differencePoints > 0 ? '+' : ''}
                                    {signal.differencePoints} pp
                                  </span>
                                  <div className="context-signal-main">
                                    <strong>{signal.diseaseTitle}</strong>
                                    <span>
                                      {signal.questionLabel}: {signal.answerLabel}
                                    </span>
                                  </div>
                                  <div className="context-signal-count">
                                    <strong>{formatNumber(signal.diseaseCases)}</strong>
                                    <span>
                                      of {formatNumber(signal.diseaseTotal)} responses
                                    </span>
                                  </div>
                                  <span className="context-signal-index">
                                    {String(index + 1).padStart(2, '0')}
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="chart-empty">
                              No context association yet meets the k=
                              {contextData.meta.threshold} publication threshold.
                            </div>
                          )}
                          <div className="context-disclaimer">
                            <LockKeyhole size={14} />
                            <span>
                              Difference is percentage points above or below the
                              national share for the same question and answer.
                              These are descriptive signals, not causal findings.
                            </span>
                          </div>
                        </article>

                        <article className="context-distribution-card">
                          <div className="card-heading">
                            <div>
                              <span className="card-kicker">Question distribution</span>
                              <h2>
                                {diseaseCode
                                  ? `Context among ${formatNumber(overview.summary.totalCases)} selected cases`
                                  : 'National context picture'}
                              </h2>
                            </div>
                          </div>
                          <div className="context-question-select">
                            <SearchableSelect
                              label="Question"
                              value={contextQuestion}
                              onChange={setContextQuestion}
                              options={contextData.questions.map((question) => ({
                                value: question.key,
                                label: question.label,
                                description: question.description,
                                badge: question.sensitive ? '18+' : undefined,
                              }))}
                              placeholder="Choose a context question"
                            />
                          </div>
                          {contextQuestionMeta?.sensitive && (
                            <div className="sensitive-context-note">
                              <LockKeyhole size={14} />
                              <span>
                                Sensitive context: adult 18+ only, national only,
                                no state, LGA or facility grain. Suppressed below k=
                                {contextData.meta.threshold}.
                              </span>
                            </div>
                          )}
                          {contextDistribution.answers.length ? (
                            <div className="context-bars">
                              {contextDistribution.answers.map((answer) => {
                                const width = Math.max(3, answer.share * 100);
                                const nationalWidth =
                                  answer.nationalShare !== null &&
                                  answer.nationalShare !== undefined
                                    ? Math.max(1, answer.nationalShare * 100)
                                    : null;
                                return (
                                  <div className="context-bar-row" key={answer.value}>
                                    <div className="context-bar-head">
                                      <span>{answer.label}</span>
                                      <strong>
                                        {formatNumber(answer.cases)}
                                        <small>{formatPercent(answer.share)}</small>
                                      </strong>
                                    </div>
                                    <div className="context-bar-track">
                                      <span
                                        className="context-bar-fill"
                                        style={{ width: `${width}%` }}
                                      />
                                      {nationalWidth !== null && (
                                        <i
                                          className="context-national-marker"
                                          style={{ left: `${nationalWidth}%` }}
                                          title="National share"
                                        />
                                      )}
                                    </div>
                                    {answer.differencePoints !== null &&
                                      answer.differencePoints !== undefined && (
                                        <span
                                          className={`context-bar-diff ${
                                            answer.differencePoints >= 0
                                              ? 'is-higher'
                                              : 'is-lower'
                                          }`}
                                        >
                                          {answer.differencePoints > 0 ? '+' : ''}
                                          {answer.differencePoints} pp vs national
                                        </span>
                                      )}
                                  </div>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="chart-empty">
                              {diseaseCode
                                ? 'This diagnosis does not yet have enough publishable context responses under the selected period.'
                                : 'No answer cells meet the sensitive threshold yet.'}
                            </div>
                          )}
                          {contextDistribution.suppressedAnswers > 0 && (
                            <div className="suppressed-answer-note">
                              <LockKeyhole size={13} />
                              {contextDistribution.suppressedAnswers} answer
                              {contextDistribution.suppressedAnswers === 1 ? '' : 's'} withheld
                              below k={contextData.meta.threshold}
                            </div>
                          )}
                          {diseaseCode && (
                            <div className="context-marker-legend">
                              <span><i /> Selected disease share</span>
                              <span><b /> National share</span>
                            </div>
                          )}
                        </article>
                      </div>
                      <div className="context-privacy-foot">
                        <ShieldCheck size={16} />
                        <span>{contextData.privacyNote}</span>
                        <span className="context-grain-tag">
                          {contextData.meta.quarters.join(' · ')}
                        </span>
                      </div>
                    </>
                  ) : null}
                </section>

                <section
                  className="prescription-intelligence-section"
                  id="prescriptions"
                >
                  <div className="context-section-head">
                    <div>
                      <span className="eyebrow">Prescription intelligence</span>
                      <h2>Medicine, diagnosis and observed disposition</h2>
                      <p>
                        Examine which structured medicines are recorded for each
                        ICD-11 diagnosis across age and sex, and how encounters
                        end. This is a national, de-identified view built for
                        hypothesis generation—not clinical prescribing advice.
                        The disease filter applies; geography controls do not.
                      </p>
                    </div>
                    <span className="sensitive-privacy-badge">
                      <ShieldCheck size={15} />
                      National · k≥{prescriptionData?.meta.threshold ?? 5} ·
                      observational
                    </span>
                  </div>

                  {prescriptionLoading && !prescriptionData ? (
                    <div className="context-loading-grid">
                      <div className="chart-card skeleton-card">
                        <div className="skeleton-line skeleton-line--short" />
                        <div className="skeleton-block" />
                      </div>
                      <div className="chart-card skeleton-card">
                        <div className="skeleton-line skeleton-line--short" />
                        <div className="skeleton-block" />
                      </div>
                    </div>
                  ) : prescriptionError ? (
                    <div className="inline-error">
                      <div>
                        <strong>Prescription intelligence is unavailable</strong>
                        <p>{prescriptionError}</p>
                      </div>
                    </div>
                  ) : prescriptionData ? (
                    <>
                      <div className="rx-admin-summary">
                        <div>
                          <span>Safe medicine–diagnosis links</span>
                          <strong>
                            {formatNumber(
                              prescriptionData.summary.safeCombinations,
                            )}
                          </strong>
                        </div>
                        <div>
                          <span>Medicines observed</span>
                          <strong>
                            {formatNumber(
                              prescriptionData.summary.medicationsObserved,
                            )}
                          </strong>
                        </div>
                        <div>
                          <span>Diagnoses covered</span>
                          <strong>
                            {formatNumber(
                              prescriptionData.summary.diagnosesCovered,
                            )}
                          </strong>
                        </div>
                        <div>
                          <span>Demography cells withheld</span>
                          <strong>
                            {formatNumber(
                              prescriptionData.summary.suppressedDemographyCells,
                            )}
                          </strong>
                        </div>
                      </div>

                      <div className="rx-intelligence-grid">
                        <article className="context-signals-card rx-combinations-card">
                          <div className="card-heading">
                            <div>
                              <span className="card-kicker">
                                Prescription × disease
                              </span>
                              <h2>Observed routine-close patterns</h2>
                            </div>
                            <span className="card-note">Unadjusted · not causal</span>
                          </div>
                          {prescriptionData.combinations.length ? (
                            <div className="rx-combination-list">
                              {prescriptionData.combinations
                                .slice(0, 9)
                                .map((combination) => {
                                  const active =
                                    prescriptionData.selected?.diseaseCode ===
                                      combination.diseaseCode &&
                                    prescriptionData.selected?.medicationCode ===
                                      combination.medicationCode;
                                  const difference = combination.differencePoints;
                                  return (
                                    <button
                                      type="button"
                                      className={`rx-combination-row ${
                                        active ? 'is-active' : ''
                                      }`}
                                      key={`${combination.diseaseCode}-${combination.medicationCode}`}
                                      onClick={() =>
                                        setPrescriptionSelection({
                                          diseaseCode: combination.diseaseCode,
                                          medicationCode: combination.medicationCode,
                                        })
                                      }
                                    >
                                      <div className="rx-combo-top">
                                        <div>
                                          <strong>{combination.medicationName}</strong>
                                          <span>{combination.medicationClass}</span>
                                        </div>
                                        {difference !== null && (
                                          <span
                                            className={`rx-diff ${
                                              difference >= 0
                                                ? 'is-higher'
                                                : 'is-lower'
                                            }`}
                                          >
                                            {difference > 0 ? '+' : ''}
                                            {difference} pp
                                          </span>
                                        )}
                                      </div>
                                      <span className="rx-combo-disease">
                                        <code>{combination.diseaseCode}</code>
                                        {combination.diseaseTitle}
                                      </span>
                                      <div className="rx-combo-bar-row">
                                        <div className="rx-combo-bar">
                                          <span
                                            style={{
                                              width: `${Math.max(
                                                3,
                                                combination.routineShare * 100,
                                              )}%`,
                                            }}
                                          />
                                        </div>
                                        <strong>
                                          {formatPercent(
                                            combination.routineShare,
                                          )}
                                        </strong>
                                      </div>
                                      <div className="rx-combo-foot">
                                        <span>
                                          {formatNumber(combination.totalCases)}{' '}
                                          prescription–diagnosis links
                                        </span>
                                        <span>
                                          {formatNumber(
                                            combination.escalatedCases,
                                          )}{' '}
                                          escalated
                                        </span>
                                      </div>
                                    </button>
                                  );
                                })}
                            </div>
                          ) : (
                            <div className="chart-empty">
                              No medicine–diagnosis combination meets k=
                              {prescriptionData.meta.threshold} in this period.
                            </div>
                          )}
                          <div className="context-disclaimer">
                            <LockKeyhole size={14} />
                            <span>
                              “Routine” means the encounter was recorded as
                              treated at the facility. “Escalated” combines
                              admitted, referred and died. Neither is a cure or
                              severity-adjusted outcome measure.
                            </span>
                          </div>
                        </article>

                        <article className="context-distribution-card rx-demography-card">
                          {prescriptionData.selected ? (
                            <>
                              <div className="card-heading">
                                <div>
                                  <span className="card-kicker">
                                    Selected prescription signal
                                  </span>
                                  <h2>
                                    {prescriptionData.selected.medicationName}
                                  </h2>
                                </div>
                                <span className="card-note">
                                  k≥{prescriptionData.meta.threshold}
                                </span>
                              </div>
                              <div className="rx-selected-pattern">
                                <div>
                                  <span>{prescriptionData.selected.medicationClass}</span>
                                  <strong>
                                    <code>
                                      {prescriptionData.selected.diseaseCode}
                                    </code>
                                    {prescriptionData.selected.diseaseTitle}
                                  </strong>
                                </div>
                                <span className="rx-pattern-count">
                                  {formatNumber(
                                    prescriptionData.selected.totalCases,
                                  )}{' '}
                                  links
                                </span>
                              </div>

                              <div className="rx-outcome-split">
                                <div>
                                  <span>Routine treated</span>
                                  <strong>
                                    {formatNumber(
                                      prescriptionData.selected.routineCases,
                                    )}
                                  </strong>
                                  <small>
                                    {formatPercent(
                                      prescriptionData.selected.routineShare,
                                    )}{' '}
                                    of safe links
                                  </small>
                                </div>
                                <div>
                                  <span>Escalated</span>
                                  <strong>
                                    {formatNumber(
                                      prescriptionData.selected.escalatedCases,
                                    )}
                                  </strong>
                                  <small>admitted · referred · died</small>
                                </div>
                              </div>

                              <div className="rx-demography-head">
                                <span>Age & sex pattern</span>
                                <small>Difference vs same age/sex baseline</small>
                              </div>
                              {prescriptionData.selected.demography.length ? (
                                <div className="rx-demography-list">
                                  {prescriptionData.selected.demography.map(
                                    (row) => (
                                      <div
                                        className="rx-demography-row"
                                        key={`${row.ageBand}-${row.sex}`}
                                      >
                                        <div className="rx-demography-label">
                                          <strong>{row.ageBand}</strong>
                                          <span>
                                            {SEX_LABELS[row.sex] ?? row.sex}
                                          </span>
                                        </div>
                                        <div className="rx-demography-bar-wrap">
                                          <div className="rx-combo-bar">
                                            <span
                                              style={{
                                                width: `${Math.max(
                                                  3,
                                                  row.routineShare * 100,
                                                )}%`,
                                              }}
                                            />
                                          </div>
                                          {row.differencePoints !== null && (
                                            <span
                                              className={`rx-diff ${
                                                row.differencePoints >= 0
                                                  ? 'is-higher'
                                                  : 'is-lower'
                                              }`}
                                            >
                                              {row.differencePoints > 0
                                                ? '+'
                                                : ''}
                                              {row.differencePoints} pp
                                            </span>
                                          )}
                                        </div>
                                        <div className="rx-demography-counts">
                                          <strong>
                                            {formatPercent(row.routineShare)}
                                          </strong>
                                          <span>
                                            {formatNumber(row.totalCases)} links
                                          </span>
                                        </div>
                                      </div>
                                    ),
                                  )}
                                </div>
                              ) : (
                                <div className="chart-empty">
                                  No age/sex cell for this medicine–diagnosis
                                  pair meets k=
                                  {prescriptionData.meta.threshold}.
                                </div>
                              )}

                              {prescriptionData.selected
                                .suppressedDemographyCells > 0 && (
                                <div className="suppressed-answer-note">
                                  <LockKeyhole size={13} />
                                  {
                                    prescriptionData.selected
                                      .suppressedDemographyCells
                                  }{' '}
                                  age/sex cell
                                  {prescriptionData.selected
                                    .suppressedDemographyCells === 1
                                    ? ''
                                    : 's'}{' '}
                                  withheld below k=
                                  {prescriptionData.meta.threshold}
                                </div>
                              )}
                              <div className="context-disclaimer">
                                <ShieldCheck size={14} />
                                <span>{prescriptionData.analyticNote}</span>
                              </div>
                            </>
                          ) : (
                            <div className="chart-empty">
                              Choose a safe prescription–disease pattern to see
                              its age and sex breakdown.
                            </div>
                          )}
                        </article>
                      </div>

                      <div className="context-privacy-foot">
                        <ShieldCheck size={16} />
                        <span>{prescriptionData.privacyNote}</span>
                        <span className="context-grain-tag">
                          {prescriptionData.meta.quarters.join(' · ')}
                        </span>
                      </div>
                    </>
                  ) : null}
                </section>

                <section className="export-card" id="exports">
                  <div className="export-card-copy">
                    <span className="export-card-icon"><Database size={21} /></span>
                    <div>
                      <span className="card-kicker">Analysis-ready release</span>
                      <h2>Download the same suppressed picture for modelling</h2>
                      <p>
                        Flat, documented disease–state–month counts for statistical
                        analysis or epidemiological models. No patient, facility or
                        encounter IDs. The privacy threshold is written into the release.
                      </p>
                    </div>
                  </div>
                  <div className="export-columns">
                    {['period_month', 'state', 'disease_code', 'disease_title', 'cases'].map(
                      (column) => <code key={column}>{column}</code>,
                    )}
                  </div>
                  <div className="export-card-actions">
                    <a className="btn btn-primary btn-sm" href={exportUrl} download>
                      <ArrowDownToLine size={15} />
                      Download CSV
                    </a>
                    <a className="btn btn-secondary btn-sm" href={jsonExportUrl} download>
                      <FileJson size={15} />
                      Download JSON
                    </a>
                    <span className="export-meta">
                      Updated {formatDate(overview.summary.lastUpdated)} · k={overview.meta.privacyThreshold}
                    </span>
                  </div>
                </section>
              </>
            )}
          </>
        ) : null}
      </main>
    </div>
  );
}
