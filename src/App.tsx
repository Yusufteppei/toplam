import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Loader2, RefreshCw, WifiOff } from 'lucide-react';
import { Brand } from './components/Brand';
import { ThemeToggle } from './components/ThemeToggle';
import { ApiError, getMeta } from './lib/api';
import { LandingPage } from './pages/LandingPage';
import type { MetaResponse } from './types';

const META_CACHE_KEY = 'toplam:meta-cache';
const THEME_KEY = 'toplam:theme';

type Theme = 'light' | 'dark';

const AdminDashboard = lazy(() =>
  import('./pages/AdminDashboard').then((module) => ({
    default: module.AdminDashboard,
  })),
);
const FacilityPortal = lazy(() =>
  import('./pages/FacilityPortal').then((module) => ({
    default: module.FacilityPortal,
  })),
);

function currentPath(): string {
  return window.location.pathname.replace(/\/+$/, '') || '/';
}

function readCachedMeta(): MetaResponse | null {
  try {
    const cached = window.localStorage.getItem(META_CACHE_KEY);
    return cached ? (JSON.parse(cached) as MetaResponse) : null;
  } catch {
    return null;
  }
}

function initialTheme(): Theme {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Fall back to the operating-system preference.
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export default function App() {
  const [path, setPath] = useState(currentPath);
  const [meta, setMeta] = useState<MetaResponse | null>(() => readCachedMeta());
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [metaError, setMetaError] = useState('');
  const [theme, setTheme] = useState<Theme>(initialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Theme still applies for this session.
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'));
  }, []);

  const loadMeta = useCallback(async () => {
    setLoadingMeta(true);
    setMetaError('');
    try {
      const fresh = await getMeta();
      setMeta(fresh);
      try {
        window.localStorage.setItem(META_CACHE_KEY, JSON.stringify(fresh));
      } catch {
        // The live response still works if storage is unavailable.
      }
    } catch (error) {
      setMetaError(
        error instanceof ApiError
          ? error.message
          : 'The service registry could not be reached.',
      );
    } finally {
      setLoadingMeta(false);
    }
  }, []);

  useEffect(() => {
    void loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    const onPopState = () => setPath(currentPath());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((nextPath: string) => {
    window.history.pushState({}, '', nextPath);
    setPath(currentPath());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  if (path === '/admin') {
    if (loadingMeta && !meta) {
      return (
        <div className="portal-loading-screen">
          <Brand role="Government" />
          <ThemeToggle
            theme={theme}
            onToggle={toggleTheme}
            compact
            className="floating-theme-toggle"
          />
          <Loader2 size={24} className="spin" />
          <span>Loading the aggregate workspace…</span>
        </div>
      );
    }
    if (!meta) {
      return (
        <div className="portal-error-screen">
          <Brand onClick={() => navigate('/')} />
          <ThemeToggle
            theme={theme}
            onToggle={toggleTheme}
            compact
            className="floating-theme-toggle"
          />
          <span className="empty-panel-icon"><WifiOff size={23} /></span>
          <h1>Government dashboard is unavailable</h1>
          <p>{metaError || 'The service registry could not be loaded.'}</p>
          <div className="portal-error-actions">
            <button type="button" className="btn btn-primary btn-sm" onClick={() => void loadMeta()}>
              <RefreshCw size={15} />
              Try again
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => navigate('/')}>
              Back to home
            </button>
          </div>
        </div>
      );
    }
    return (
      <Suspense
        fallback={
          <div className="portal-loading-screen">
            <Brand role="Government" />
            <ThemeToggle
              theme={theme}
              onToggle={toggleTheme}
              compact
              className="floating-theme-toggle"
            />
            <Loader2 size={24} className="spin" />
            <span>Loading the aggregate workspace…</span>
          </div>
        }
      >
        <AdminDashboard
          meta={meta}
          onNavigate={navigate}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      </Suspense>
    );
  }

  if (path === '/facility') {
    return (
      <Suspense
        fallback={
          <div className="portal-loading-screen">
            <Brand />
            <ThemeToggle
              theme={theme}
              onToggle={toggleTheme}
              compact
              className="floating-theme-toggle"
            />
            <Loader2 size={24} className="spin" />
            <span>Opening facility workspace…</span>
          </div>
        }
      >
        <FacilityPortal
          meta={meta}
          loadingMeta={loadingMeta}
          onNavigate={navigate}
          onRetryMeta={() => void loadMeta()}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
      </Suspense>
    );
  }

  return (
    <LandingPage
      onNavigate={navigate}
      theme={theme}
      onToggleTheme={toggleTheme}
    />
  );
}
