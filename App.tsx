import { SearchX } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdminLoginModal } from './components/AdminLoginModal';
import { AdminPanel } from './components/AdminPanel';
import { AppCard } from './components/AppCard';
import { AppDetailModal } from './components/AppDetailModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { InstallGuideModal } from './components/InstallGuideModal';
import {
  DARK_SURFACE_PRESETS,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_STARTER_APPS,
} from './data/defaultStoreData';
import {
  createApp,
  deleteApp,
  fetchAdminStatus,
  recordInstall,
  resetSiteSettings,
  saveSiteSettings,
  updateAdminCredentials,
  updateApp,
} from './services/storeApi';
import { subscribeToStore } from './services/storeService';
import { AppCategory, AppFormInput, AppItem, SiteSettings } from './types/store';

function StorefrontApp() {
  const [apps, setApps] = useState<AppItem[]>(DEFAULT_STARTER_APPS);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [authToken, setAuthToken] = useState<string | null>(null);
  const [adminUsername, setAdminUsername] = useState<string>('admin');
  const [envOverrideActive, setEnvOverrideActive] = useState<boolean>(false);

  const [viewMode, setViewMode] = useState<'storefront' | 'admin'>('storefront');
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [guideModalOpen, setGuideModalOpen] = useState(false);
  const [selectedAppDetail, setSelectedAppDetail] = useState<AppItem | null>(null);
  const initialGuideTriggeredRef = useRef(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | AppCategory>('All');

  useEffect(() => {
    let active = true;
    const unsubscribe = subscribeToStore(
      (data) => {
        if (!active) return;
        setApps(data.apps);
        setSettings(data.settings);
        if (data.settings.guideAutoOpen && !initialGuideTriggeredRef.current) {
          initialGuideTriggeredRef.current = true;
          setGuideModalOpen(true);
        }
        setLoadingCatalog(false);
      },
      (err) => {
        console.error('Failed to sync catalog from Firestore:', err);
        if (!active) return;
        setLoadingCatalog(false);
        if (!initialGuideTriggeredRef.current && DEFAULT_SITE_SETTINGS.guideAutoOpen) {
          initialGuideTriggeredRef.current = true;
          setGuideModalOpen(true);
        }
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('dark');

    const preset =
      settings.darkSurfacePreset !== 'custom'
        ? DARK_SURFACE_PRESETS[settings.darkSurfacePreset]
        : null;

    const bgHex = preset ? preset.bg : settings.customBgColor || '#09090B';
    const cardHex = preset ? preset.card : settings.customCardColor || '#121216';

    root.style.setProperty('--store-bg', bgHex);
    root.style.setProperty('--store-card', cardHex);
    root.style.setProperty('--accent-primary', settings.accentColor || '#3B82F6');
    root.style.setProperty(
      '--font-display',
      `"${settings.displayFont}", system-ui, -apple-system, sans-serif`
    );
    root.style.setProperty(
      '--font-sans',
      `"${settings.bodyFont}", system-ui, -apple-system, sans-serif`
    );

    document.title = `${settings.siteName} — Curated Games & Essential Tools`;
  }, [settings]);

  const counts = useMemo(() => {
    const games = apps.filter((a) => a.category === 'Games').length;
    const tools = apps.filter((a) => a.category === 'Tools').length;
    return { all: apps.length, games, tools };
  }, [apps]);



  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return apps.filter((app) => {
      if (selectedCategory !== 'All' && app.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        app.name.toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q) ||
        app.developer.toLowerCase().includes(q) ||
        app.badge.toLowerCase().includes(q) ||
        app.description.toLowerCase().includes(q)
      );
    });
  }, [apps, searchQuery, selectedCategory]);

  const featuredApps = useMemo(() => {
    return apps.filter(
      (app) => app.badge === 'Featured' || app.badge === "Editor's Choice"
    );
  }, [apps]);

  const gamesApps = useMemo(() => {
    return filteredApps.filter((app) => app.category === 'Games');
  }, [filteredApps]);

  const toolsApps = useMemo(() => {
    return filteredApps.filter((app) => app.category === 'Tools');
  }, [filteredApps]);

  const handleInstallApp = useCallback(async (app: AppItem) => {
    try {
      const res = await recordInstall(app.id);
      setApps(res.apps);
    } catch (err) {
      console.error('Failed to record install:', err);
    }
  }, []);

  const handleSecretAdminTrigger = useCallback(() => {
    if (authToken) {
      setViewMode('admin');
      return;
    }
    setLoginModalOpen(true);
  }, [authToken]);

  const handleAuthenticated = useCallback(async (token: string, username: string) => {
    setAuthToken(token);
    setAdminUsername(username);
    try {
      const status = await fetchAdminStatus(token);
      setEnvOverrideActive(status.envOverrideActive);
    } catch {
      setEnvOverrideActive(false);
    }
    setLoginModalOpen(false);
    setViewMode('admin');
  }, []);

  const handleNavigateSection = useCallback(
    (section: 'discover' | 'featured' | AppCategory) => {
      if (section === 'discover') {
        setSelectedCategory('All');
        setSearchQuery('');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (section === 'featured') {
        setSelectedCategory('All');
        setSearchQuery('');
        window.setTimeout(() => {
          document.getElementById('featured-section')?.scrollIntoView({ behavior: 'smooth' });
        }, 40);
        return;
      }
      setSelectedCategory(section);
      window.setTimeout(() => {
        document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
      }, 40);
    },
    []
  );

  const handleCreateApp = async (input: AppFormInput) => {
    if (!authToken) throw new Error('Session expired.');
    const res = await createApp(authToken, input);
    setApps(res.apps);
  };

  const handleUpdateApp = async (appId: string, input: AppFormInput) => {
    if (!authToken) throw new Error('Session expired.');
    const res = await updateApp(authToken, appId, input);
    setApps(res.apps);
  };

  const handleDeleteApp = async (appId: string) => {
    if (!authToken) throw new Error('Session expired.');
    const res = await deleteApp(authToken, appId);
    setApps(res.apps);
  };

  const handleSaveSettings = async (nextSettings: SiteSettings) => {
    if (!authToken) throw new Error('Session expired.');
    const res = await saveSiteSettings(authToken, nextSettings);
    setSettings(res.settings);
  };

  const handleResetSettings = async () => {
    if (!authToken) throw new Error('Session expired.');
    const res = await resetSiteSettings(authToken);
    setSettings(res.settings);
  };

  const handleUpdateCredentials = async (
    currentPassword: string,
    newUsername: string,
    newPassword: string
  ) => {
    if (!authToken) throw new Error('Session expired.');
    const res = await updateAdminCredentials(
      authToken,
      currentPassword,
      newUsername,
      newPassword
    );
    setAuthToken(res.token);
    setAdminUsername(res.username);
  };

  const handleSignOut = () => {
    setAuthToken(null);
    setViewMode('storefront');
  };

  if (viewMode === 'admin' && authToken) {
    return (
      <AdminPanel
        authToken={authToken}
        adminUsername={adminUsername}
        envOverrideActive={envOverrideActive}
        apps={apps}
        settings={settings}
        onExitAdmin={() => setViewMode('storefront')}
        onSignOut={handleSignOut}
        onCreateApp={handleCreateApp}
        onUpdateApp={handleUpdateApp}
        onDeleteApp={handleDeleteApp}
        onSaveSettings={handleSaveSettings}
        onResetSettings={handleResetSettings}
        onUpdateCredentials={handleUpdateCredentials}
      />
    );
  }

  const isFiltering = searchQuery.trim().length > 0 || selectedCategory !== 'All';
  const gridClass =
    settings.gridColumns === 2
      ? 'grid grid-cols-1 md:grid-cols-2 gap-6'
      : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6';

  return (
    <div
      className="min-h-screen flex flex-col text-zinc-100"
      style={{ backgroundColor: 'var(--store-bg)' }}
    >
      <Header
        settings={settings}
        onSecretAdminTrigger={handleSecretAdminTrigger}
        onOpenGuide={() => setGuideModalOpen(true)}
        onNavigateSection={handleNavigateSection}
      />

      <main className="flex-1">
        <HeroSection
          settings={settings}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          counts={counts}
        />

        <div
          id="catalog-section"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12"
        >
          {loadingCatalog ? (
            <div className={gridClass}>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  style={{ backgroundColor: 'var(--store-card)' }}
                  className="h-48 rounded-xl border border-white/10 animate-pulse p-5"
                />
              ))}
            </div>
          ) : isFiltering ? (
            <section aria-label="Filtered results">
              <div className="flex items-baseline justify-between gap-4 mb-6">
                <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                  {selectedCategory === 'All'
                    ? 'Search Results'
                    : selectedCategory === 'Games'
                      ? settings.gamesSectionTitle
                      : settings.toolsSectionTitle}
                </h2>
                <span className="text-xs font-mono-num text-zinc-400">
                  {filteredApps.length} {filteredApps.length === 1 ? 'app' : 'apps'}
                </span>
              </div>

              {filteredApps.length === 0 ? (
                <div
                  style={{ backgroundColor: 'var(--store-card)' }}
                  className="border border-white/10 rounded-xl p-12 text-center"
                >
                  <div className="w-12 h-12 rounded-xl bg-white/[0.06] text-zinc-400 flex items-center justify-center mx-auto mb-4">
                    <SearchX className="w-6 h-6" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-white">
                    No matching apps found
                  </h3>
                  <p className="text-sm text-zinc-400 mt-1 mb-5">
                    Try a different keyword or switch back to all categories.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('All');
                    }}
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                    className="px-4 py-2 text-sm font-semibold rounded-lg text-white hover:brightness-110 transition-all cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className={gridClass}>
                  {filteredApps.map((app) => (
                    <AppCard
                      key={app.id}
                      app={app}
                      installLabel={settings.installButtonLabel}
                      detailsLabel={settings.detailsButtonLabel}
                      density={settings.cardDensity}
                      radius={settings.cardRadius}
                      onInstall={handleInstallApp}
                      onViewDetails={(item) => setSelectedAppDetail(item)}
                    />
                  ))}
                </div>
              )}
            </section>
          ) : (
            <div className="space-y-12">
              {settings.showFeaturedSection && featuredApps.length > 0 && (
                <section id="featured-section" aria-labelledby="featured-heading">
                  <div className="flex items-baseline justify-between gap-4 mb-6">
                    <h2
                      id="featured-heading"
                      className="font-display text-xl sm:text-2xl font-bold text-white"
                    >
                      {settings.featuredSectionTitle}
                    </h2>
                    <span className="text-xs font-mono-num text-zinc-400">
                      {featuredApps.length} selected
                    </span>
                  </div>
                  <div className={gridClass}>
                    {featuredApps.map((app) => (
                      <AppCard
                        key={`featured-${app.id}`}
                        app={app}
                        installLabel={settings.installButtonLabel}
                        detailsLabel={settings.detailsButtonLabel}
                        density={settings.cardDensity}
                        radius={settings.cardRadius}
                        onInstall={handleInstallApp}
                        onViewDetails={(item) => setSelectedAppDetail(item)}
                      />
                    ))}
                  </div>
                </section>
              )}

              {gamesApps.length > 0 && (
                <section id="games-section" aria-labelledby="games-heading">
                  <div className="flex items-baseline justify-between gap-4 mb-6">
                    <h2
                      id="games-heading"
                      className="font-display text-xl sm:text-2xl font-bold text-white"
                    >
                      {settings.gamesSectionTitle}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setSelectedCategory('Games')}
                      style={{ color: 'var(--accent-primary)' }}
                      className="text-xs font-semibold hover:underline underline-offset-4 cursor-pointer"
                    >
                      View all ({gamesApps.length})
                    </button>
                  </div>
                  <div className={gridClass}>
                    {gamesApps.map((app) => (
                      <AppCard
                        key={app.id}
                        app={app}
                        installLabel={settings.installButtonLabel}
                        detailsLabel={settings.detailsButtonLabel}
                        density={settings.cardDensity}
                        radius={settings.cardRadius}
                        onInstall={handleInstallApp}
                        onViewDetails={(item) => setSelectedAppDetail(item)}
                      />
                    ))}
                  </div>
                </section>
              )}

              {toolsApps.length > 0 && (
                <section id="tools-section" aria-labelledby="tools-heading">
                  <div className="flex items-baseline justify-between gap-4 mb-6">
                    <h2
                      id="tools-heading"
                      className="font-display text-xl sm:text-2xl font-bold text-white"
                    >
                      {settings.toolsSectionTitle}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setSelectedCategory('Tools')}
                      style={{ color: 'var(--accent-primary)' }}
                      className="text-xs font-semibold hover:underline underline-offset-4 cursor-pointer"
                    >
                      View all ({toolsApps.length})
                    </button>
                  </div>
                  <div className={gridClass}>
                    {toolsApps.map((app) => (
                      <AppCard
                        key={app.id}
                        app={app}
                        installLabel={settings.installButtonLabel}
                        detailsLabel={settings.detailsButtonLabel}
                        density={settings.cardDensity}
                        radius={settings.cardRadius}
                        onInstall={handleInstallApp}
                        onViewDetails={(item) => setSelectedAppDetail(item)}
                      />
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      </main>

      <footer
        className="border-t border-white/10"
        style={{ backgroundColor: 'var(--store-bg)' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-400">
          <p>
            {settings.footerCopyrightText} {settings.footerText}
          </p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => handleNavigateSection('Games')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {settings.navGamesLabel}
            </button>
            <button
              type="button"
              onClick={() => handleNavigateSection('Tools')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {settings.navToolsLabel}
            </button>
            <button
              type="button"
              onClick={() => setGuideModalOpen(true)}
              className="hover:text-white transition-colors cursor-pointer"
            >
              {settings.guideButtonLabel}
            </button>
          </div>
        </div>
      </footer>

      <InstallGuideModal
        isOpen={guideModalOpen}
        settings={settings}
        onClose={() => setGuideModalOpen(false)}
      />

      <AppDetailModal
        app={selectedAppDetail}
        installLabel={settings.installButtonLabel}
        onInstall={handleInstallApp}
        onClose={() => setSelectedAppDetail(null)}
      />

      <AdminLoginModal
        isOpen={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StorefrontApp />
    </ErrorBoundary>
  );
}
