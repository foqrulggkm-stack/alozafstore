import {
  ArrowLeft,
  Check,
  ImagePlus,
  KeyRound,
  LayoutGrid,
  LogOut,
  Palette,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ACCENT_PRESETS,
  DARK_SURFACE_PRESETS,
  DEFAULT_SITE_SETTINGS,
} from '../data/defaultStoreData';
import { uploadImageFromFile } from '../services/storeApi';
import {
  AppCategory,
  AppFormInput,
  AppItem,
  BodyFontOption,
  CardDensity,
  CardRadius,
  DarkSurfacePreset,
  DisplayFontOption,
  SiteSettings,
} from '../types/store';
import { AppFormModal } from './AppFormModal';
import { AppIcon } from './AppIcon';

interface AdminPanelProps {
  authToken: string;
  adminUsername: string;
  envOverrideActive: boolean;
  apps: AppItem[];
  settings: SiteSettings;
  onExitAdmin: () => void;
  onSignOut: () => void;
  onCreateApp: (input: AppFormInput) => Promise<void>;
  onUpdateApp: (appId: string, input: AppFormInput) => Promise<void>;
  onDeleteApp: (appId: string) => Promise<void>;
  onSaveSettings: (nextSettings: SiteSettings) => Promise<void>;
  onResetSettings: () => Promise<void>;
  onUpdateCredentials: (
    currentPassword: string,
    newUsername: string,
    newPassword: string
  ) => Promise<void>;
}

const DISPLAY_FONT_OPTIONS: DisplayFontOption[] = [
  'Bricolage Grotesque',
  'Outfit',
  'Archivo',
  'Plus Jakarta Sans',
  'Playfair Display',
];

const BODY_FONT_OPTIONS: BodyFontOption[] = ['Plus Jakarta Sans', 'Manrope', 'DM Sans'];

export function AdminPanel({
  authToken,
  adminUsername,
  envOverrideActive,
  apps,
  settings,
  onExitAdmin,
  onSignOut,
  onCreateApp,
  onUpdateApp,
  onDeleteApp,
  onSaveSettings,
  onResetSettings,
  onUpdateCredentials,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<
    'catalog' | 'customization' | 'guide' | 'security'
  >('catalog');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | AppCategory>('All');
  const [formOpen, setFormOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<AppItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const [draftSettings, setDraftSettings] = useState<SiteSettings>(settings);
  const heroFileRef = useRef<HTMLInputElement | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newUsername, setNewUsername] = useState(adminUsername);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  useEffect(() => {
    setNewUsername(adminUsername);
  }, [adminUsername]);

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return apps.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.developer.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [apps, searchQuery, categoryFilter]);

  const stats = useMemo(() => {
    const games = apps.filter((a) => a.category === 'Games').length;
    const tools = apps.filter((a) => a.category === 'Tools').length;
    return { total: apps.length, games, tools };
  }, [apps]);

  function showStatus(type: 'success' | 'error', text: string) {
    setStatusBanner({ type, text });
    window.setTimeout(() => {
      setStatusBanner((curr) => (curr?.text === text ? null : curr));
    }, 4500);
  }

  async function handleSaveAppForm(data: AppFormInput, existingId?: string) {
    if (existingId) {
      await onUpdateApp(existingId, data);
      showStatus('success', `Updated "${data.name}".`);
    } else {
      await onCreateApp(data);
      showStatus('success', `Published "${data.name}" to the storefront.`);
    }
  }

  async function handleConfirmDelete(app: AppItem) {
    setBusyAction(true);
    try {
      await onDeleteApp(app.id);
      setConfirmDeleteId(null);
      showStatus('success', `Deleted "${app.name}".`);
    } catch (err) {
      showStatus('error', err instanceof Error ? err.message : 'Failed to delete app.');
    } finally {
      setBusyAction(false);
    }
  }

  async function handleHeroFilePicked(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingHero(true);
    try {
      const url = await uploadImageFromFile(authToken, file);
      setDraftSettings((s) => ({ ...s, heroImageUrl: url }));
      showStatus('success', 'Hero image uploaded. Click "Save All Changes" to publish.');
    } catch (err) {
      showStatus('error', err instanceof Error ? err.message : 'Failed to upload hero image.');
    } finally {
      setUploadingHero(false);
    }
  }

  async function handleSaveCustomization(e: FormEvent) {
    e.preventDefault();
    setBusyAction(true);
    try {
      await onSaveSettings(draftSettings);
      showStatus('success', 'Website customization saved and applied live.');
    } catch (err) {
      showStatus('error', err instanceof Error ? err.message : 'Failed to save customization.');
    } finally {
      setBusyAction(false);
    }
  }

  async function handleResetDefaults() {
    setBusyAction(true);
    try {
      await onResetSettings();
      showStatus('success', 'Restored all default website settings.');
    } catch (err) {
      showStatus('error', err instanceof Error ? err.message : 'Failed to reset settings.');
    } finally {
      setBusyAction(false);
    }
  }

  async function handleCredentialsSubmit(e: FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      showStatus('error', 'New password and confirmation do not match.');
      return;
    }
    setBusyAction(true);
    try {
      await onUpdateCredentials(currentPassword, newUsername.trim(), newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showStatus('success', 'Admin username and password updated.');
    } catch (err) {
      showStatus('error', err instanceof Error ? err.message : 'Failed to update credentials.');
    } finally {
      setBusyAction(false);
    }
  }

  function applySurfacePreset(preset: Exclude<DarkSurfacePreset, 'custom'>) {
    const colors = DARK_SURFACE_PRESETS[preset];
    setDraftSettings((s) => ({
      ...s,
      darkSurfacePreset: preset,
      customBgColor: colors.bg,
      customCardColor: colors.card,
    }));
  }

  return (
    <div
      className="min-h-screen text-zinc-100"
      style={{ backgroundColor: 'var(--store-bg)' }}
    >
      <header
        className="sticky top-0 z-30 backdrop-blur-md border-b border-white/10"
        style={{ backgroundColor: 'color-mix(in srgb, var(--store-bg) 92%, transparent)' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onExitAdmin}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium rounded-lg border border-white/12 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.1] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Storefront</span>
            </button>
            <div className="hidden sm:flex items-center gap-2 text-sm text-zinc-400 truncate">
              <span>/</span>
              <span className="font-semibold text-white truncate">
                {settings.siteName} Admin Studio
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden md:inline text-xs text-zinc-400 font-mono-num">
              @{adminUsername}
            </span>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium rounded-lg border border-white/12 text-zinc-300 hover:bg-white/[0.08] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {statusBanner && (
          <div
            role="status"
            className={`mb-6 px-4 py-3 rounded-xl border text-sm font-medium flex items-center justify-between ${
              statusBanner.type === 'success'
                ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-200'
                : 'bg-red-500/15 border-red-500/30 text-red-200'
            }`}
          >
            <span>{statusBanner.text}</span>
            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              className="text-xs underline ml-4 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-8">
          <aside className="lg:w-64 shrink-0">
            <nav aria-label="Admin sections" className="flex flex-wrap lg:flex-col gap-1.5">
              {[
                { id: 'catalog', label: 'Apps Catalog', icon: LayoutGrid },
                { id: 'customization', label: 'Full Site Customization', icon: Palette },
                { id: 'guide', label: 'Play Protect Guide', icon: ShieldAlert },
                { id: 'security', label: 'Admin Credentials', icon: KeyRound },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as typeof activeTab)}
                    style={active ? { backgroundColor: 'var(--accent-primary)' } : undefined}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors text-left cursor-pointer whitespace-nowrap ${
                      active ? 'text-white' : 'text-zinc-400 hover:text-white hover:bg-white/[0.06]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          <main className="flex-1 min-w-0">
            {/* TAB 1: APPS CATALOG */}
            {activeTab === 'catalog' && (
              <div className="space-y-6">
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { label: 'Total Apps', val: stats.total },
                    { label: 'Games', val: stats.games },
                    { label: 'Tools', val: stats.tools },
                  ].map((kpi) => (
                    <div
                      key={kpi.label}
                      style={{ backgroundColor: 'var(--store-card)' }}
                      className="border border-white/10 rounded-xl p-4"
                    >
                      <p className="text-xs font-medium text-zinc-400">{kpi.label}</p>
                      <p className="mt-1 font-display text-xl sm:text-2xl font-bold font-mono-num text-white">
                        {kpi.val}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
                    <div className="relative flex-1 max-w-sm">
                      <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Filter catalog..."
                        className="w-full h-10 pl-9 pr-3 rounded-lg border border-white/12 bg-white/[0.04] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                      />
                    </div>
                    <div className="inline-flex p-1 bg-white/[0.04] border border-white/10 rounded-lg self-start">
                      {(['All', 'Games', 'Tools'] as const).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setCategoryFilter(cat)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                            categoryFilter === cat
                              ? 'bg-white/15 text-white'
                              : 'text-zinc-400 hover:text-white'
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingApp(null);
                      setFormOpen(true);
                    }}
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg text-white hover:brightness-110 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add New App</span>
                  </button>
                </div>

                <div
                  style={{ backgroundColor: 'var(--store-card)' }}
                  className="border border-white/10 rounded-xl overflow-hidden"
                >
                  {filteredApps.length === 0 ? (
                    <div className="p-10 text-center">
                      <p className="text-sm font-medium text-white">No matching apps</p>
                      <p className="text-xs text-zinc-400 mt-1 mb-4">
                        Add a new app or clear your filter.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingApp(null);
                          setFormOpen(true);
                        }}
                        style={{ backgroundColor: 'var(--accent-primary)' }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg text-white cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        Add New App
                      </button>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-white/10 text-xs font-semibold text-zinc-400 bg-black/25">
                            <th className="py-3 px-4">Application</th>
                            <th className="py-3 px-4">Category</th>
                            <th className="py-3 px-4">Highlight</th>
                            <th className="py-3 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/8 text-sm">
                          {filteredApps.map((app) => (
                            <tr
                              key={app.id}
                              className="hover:bg-white/[0.03] transition-colors"
                            >
                              <td className="py-3 px-4">
                                <div className="flex items-center gap-3 min-w-[180px]">
                                  <AppIcon
                                    name={app.name}
                                    iconUrl={app.iconUrl}
                                    category={app.category}
                                    size="sm"
                                  />
                                  <div className="min-w-0">
                                    <p className="font-semibold text-white truncate">{app.name}</p>
                                    <p className="text-xs text-zinc-400 truncate">
                                      {app.developer || 'Independent'}
                                      {app.version ? ` · v${app.version}` : ''}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 px-4 text-zinc-300 whitespace-nowrap">
                                {app.category}
                              </td>
                              <td className="py-3 px-4 text-zinc-400 whitespace-nowrap">
                                {app.badge || '—'}
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                {confirmDeleteId === app.id ? (
                                  <div className="inline-flex items-center gap-2">
                                    <button
                                      type="button"
                                      disabled={busyAction}
                                      onClick={() => handleConfirmDelete(app)}
                                      className="px-2.5 py-1 text-xs font-semibold rounded bg-red-600 text-white hover:bg-red-700 cursor-pointer"
                                    >
                                      Confirm
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(null)}
                                      className="px-2.5 py-1 text-xs font-medium rounded border border-white/15 text-zinc-300 hover:bg-white/10 cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingApp(app);
                                        setFormOpen(true);
                                      }}
                                      aria-label={`Edit ${app.name}`}
                                      className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                                    >
                                      <Pencil className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(app.id)}
                                      aria-label={`Delete ${app.name}`}
                                      className="p-2 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: FULL SITE CUSTOMIZATION */}
            {activeTab === 'customization' && (
              <form
                onSubmit={handleSaveCustomization}
                style={{ backgroundColor: 'var(--store-card)' }}
                className="border border-white/10 rounded-xl p-6 sm:p-7 space-y-8"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
                  <div>
                    <h2 className="font-display text-lg font-bold text-white">
                      Full Site Customization
                    </h2>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Customize every text label, banner, hero graphic, dark color palette, font
                      pairing, and grid layout across the entire website.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleResetDefaults}
                    disabled={busyAction}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-white/12 text-zinc-300 hover:bg-white/10 transition-colors self-start cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset All Defaults</span>
                  </button>
                </div>

                {/* Branding & Top Navigation Labels */}
                <section className="space-y-4">
                  <h3 className="text-sm font-semibold text-white">
                    1. Brand Name &amp; Navigation Labels
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-1">
                        Store Brand Name
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={60}
                        value={draftSettings.siteName}
                        onChange={(e) =>
                          setDraftSettings((s) => ({ ...s, siteName: e.target.value }))
                        }
                        className="w-full h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-1">
                        Discover Link Label
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={24}
                        value={draftSettings.navDiscoverLabel}
                        onChange={(e) =>
                          setDraftSettings((s) => ({ ...s, navDiscoverLabel: e.target.value }))
                        }
                        className="w-full h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-1">
                        Featured Link Label
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={24}
                        value={draftSettings.navFeaturedLabel}
                        onChange={(e) =>
                          setDraftSettings((s) => ({ ...s, navFeaturedLabel: e.target.value }))
                        }
                        className="w-full h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-1">
                        Games Link Label
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={24}
                        value={draftSettings.navGamesLabel}
                        onChange={(e) =>
                          setDraftSettings((s) => ({ ...s, navGamesLabel: e.target.value }))
                        }
                        className="w-full h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-1">
                        Tools Link Label
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={24}
                        value={draftSettings.navToolsLabel}
                        onChange={(e) =>
                          setDraftSettings((s) => ({ ...s, navToolsLabel: e.target.value }))
                        }
                        className="w-full h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-1">
                        Guide Button Label
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={28}
                        value={draftSettings.guideButtonLabel}
                        onChange={(e) =>
                          setDraftSettings((s) => ({ ...s, guideButtonLabel: e.target.value }))
                        }
                        className="w-full h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                      />
                    </div>
                  </div>
                </section>

                {/* Announcement Banner */}
                <section className="pt-6 border-t border-white/10 space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        2. Top Announcement Banner
                      </h3>
                      <p className="text-xs text-zinc-400">
                        Slim promotional bar above the main navigation.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={draftSettings.promoBannerEnabled}
                      onClick={() =>
                        setDraftSettings((s) => ({
                          ...s,
                          promoBannerEnabled: !s.promoBannerEnabled,
                        }))
                      }
                      style={
                        draftSettings.promoBannerEnabled
                          ? { backgroundColor: 'var(--accent-primary)' }
                          : undefined
                      }
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                        draftSettings.promoBannerEnabled
                          ? 'border-transparent text-white'
                          : 'bg-white/[0.04] border-white/12 text-zinc-300'
                      }`}
                    >
                      {draftSettings.promoBannerEnabled ? 'Visible' : 'Hidden'}
                    </button>
                  </div>

                  <input
                    type="text"
                    maxLength={180}
                    value={draftSettings.promoBannerText}
                    onChange={(e) =>
                      setDraftSettings((s) => ({ ...s, promoBannerText: e.target.value }))
                    }
                    placeholder="Announcement text..."
                    className="w-full h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                  />
                </section>

                {/* Optional Hero Banner */}
                <section className="pt-6 border-t border-white/10 space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        3. Hero Banner (Optional)
                      </h3>
                      <p className="text-xs text-zinc-400">
                        Disabled by default. Turn on only if you want to show a hero banner above
                        the app catalog.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={draftSettings.showHeroBanner}
                      onClick={() =>
                        setDraftSettings((s) => ({
                          ...s,
                          showHeroBanner: !s.showHeroBanner,
                        }))
                      }
                      style={
                        draftSettings.showHeroBanner
                          ? { backgroundColor: 'var(--accent-primary)' }
                          : undefined
                      }
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        draftSettings.showHeroBanner
                          ? 'border-transparent text-white'
                          : 'bg-white/[0.04] border-white/12 text-zinc-300'
                      }`}
                    >
                      {draftSettings.showHeroBanner ? 'Enabled' : 'Disabled'}
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1">
                      Search Input Placeholder
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={draftSettings.searchPlaceholder}
                      onChange={(e) =>
                        setDraftSettings((s) => ({ ...s, searchPlaceholder: e.target.value }))
                      }
                      className="w-full max-w-md h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                    />
                  </div>

                  {draftSettings.showHeroBanner && (
                    <div className="space-y-4 pt-2">
                      <div>
                        <label className="block text-xs font-medium text-zinc-400 mb-1">
                          Hero Kicker / Eyebrow (Optional)
                        </label>
                        <input
                          type="text"
                          maxLength={40}
                          value={draftSettings.heroEyebrow}
                          onChange={(e) =>
                            setDraftSettings((s) => ({ ...s, heroEyebrow: e.target.value }))
                          }
                          placeholder="e.g. Featured Release"
                          className="w-full h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-zinc-400 mb-1">
                          Hero Title (Optional)
                        </label>
                        <input
                          type="text"
                          maxLength={160}
                          value={draftSettings.heroTitle}
                          onChange={(e) =>
                            setDraftSettings((s) => ({ ...s, heroTitle: e.target.value }))
                          }
                          placeholder="Enter hero headline..."
                          className="w-full h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-zinc-400 mb-1">
                          Hero Subtitle (Optional)
                        </label>
                        <textarea
                          rows={2}
                          maxLength={360}
                          value={draftSettings.heroSubtitle}
                          onChange={(e) =>
                            setDraftSettings((s) => ({ ...s, heroSubtitle: e.target.value }))
                          }
                          placeholder="Enter supporting banner text..."
                          className="w-full p-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                        />
                      </div>

                      {/* Hero Image Picker */}
                      <div className="p-4 rounded-xl bg-black/30 border border-white/10 flex flex-col sm:flex-row sm:items-center gap-4">
                        {draftSettings.heroImageUrl ? (
                          <img
                            src={draftSettings.heroImageUrl}
                            alt="Hero banner preview"
                            className="w-32 h-20 object-cover rounded-lg border border-white/12 shrink-0 bg-zinc-900"
                          />
                        ) : (
                          <div className="w-32 h-20 rounded-lg border border-dashed border-white/15 shrink-0 bg-black/40 flex items-center justify-center text-[11px] text-zinc-500">
                            No Image
                          </div>
                        )}
                        <div className="flex-1 min-w-0 space-y-2">
                          <label className="block text-xs font-medium text-zinc-300">
                            Hero Banner Image (Optional — Upload from Gallery or Paste URL)
                          </label>
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              ref={heroFileRef}
                              type="file"
                              accept="image/png,image/jpeg,image/webp,image/gif"
                              onChange={handleHeroFilePicked}
                              className="hidden"
                            />
                            <button
                              type="button"
                              onClick={() => heroFileRef.current?.click()}
                              disabled={uploadingHero}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-white/15 bg-white/[0.06] text-white hover:bg-white/[0.12] cursor-pointer"
                            >
                              <ImagePlus className="w-3.5 h-3.5" />
                              <span>{uploadingHero ? 'Uploading...' : 'Choose Image'}</span>
                            </button>
                            {draftSettings.heroImageUrl && (
                              <button
                                type="button"
                                onClick={() =>
                                  setDraftSettings((s) => ({
                                    ...s,
                                    heroImageUrl: '',
                                  }))
                                }
                                className="px-2.5 py-1.5 text-xs text-zinc-400 hover:text-red-300 cursor-pointer"
                              >
                                Remove Image
                              </button>
                            )}
                          </div>
                          <input
                            type="text"
                            maxLength={500}
                            value={draftSettings.heroImageUrl}
                            onChange={(e) =>
                              setDraftSettings((s) => ({ ...s, heroImageUrl: e.target.value }))
                            }
                            placeholder="https://example.com/banner.jpg"
                            className="w-full h-9 px-3 rounded-lg border border-white/12 bg-black/40 text-xs text-zinc-300 focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </section>

                {/* Labels, Headings & Footer */}
                <section className="pt-6 border-t border-white/10 space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="text-sm font-semibold text-white">
                      4. Section Headings, Button Labels &amp; Footer
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        setDraftSettings((s) => ({
                          ...s,
                          showFeaturedSection: !s.showFeaturedSection,
                        }))
                      }
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                        draftSettings.showFeaturedSection
                          ? 'border-white/20 bg-white/10 text-white'
                          : 'border-white/10 bg-black/30 text-zinc-400'
                      }`}
                    >
                      Featured Section: {draftSettings.showFeaturedSection ? 'On' : 'Off'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-1">
                        Featured Heading
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={draftSettings.featuredSectionTitle}
                        onChange={(e) =>
                          setDraftSettings((s) => ({
                            ...s,
                            featuredSectionTitle: e.target.value,
                          }))
                        }
                        className="w-full h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-1">
                        Games Heading
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={draftSettings.gamesSectionTitle}
                        onChange={(e) =>
                          setDraftSettings((s) => ({ ...s, gamesSectionTitle: e.target.value }))
                        }
                        className="w-full h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-1">
                        Tools Heading
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={80}
                        value={draftSettings.toolsSectionTitle}
                        onChange={(e) =>
                          setDraftSettings((s) => ({ ...s, toolsSectionTitle: e.target.value }))
                        }
                        className="w-full h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-1">
                        All Tab
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={20}
                        value={draftSettings.filterAllLabel}
                        onChange={(e) =>
                          setDraftSettings((s) => ({ ...s, filterAllLabel: e.target.value }))
                        }
                        className="w-full h-9 px-3 rounded-lg border border-white/12 bg-black/40 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-1">
                        Games Tab
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={20}
                        value={draftSettings.filterGamesLabel}
                        onChange={(e) =>
                          setDraftSettings((s) => ({ ...s, filterGamesLabel: e.target.value }))
                        }
                        className="w-full h-9 px-3 rounded-lg border border-white/12 bg-black/40 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-1">
                        Tools Tab
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={20}
                        value={draftSettings.filterToolsLabel}
                        onChange={(e) =>
                          setDraftSettings((s) => ({ ...s, filterToolsLabel: e.target.value }))
                        }
                        className="w-full h-9 px-3 rounded-lg border border-white/12 bg-black/40 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-1">
                        Install Button
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={24}
                        value={draftSettings.installButtonLabel}
                        onChange={(e) =>
                          setDraftSettings((s) => ({ ...s, installButtonLabel: e.target.value }))
                        }
                        className="w-full h-9 px-3 rounded-lg border border-white/12 bg-black/40 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-1">
                        Details Button
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={24}
                        value={draftSettings.detailsButtonLabel}
                        onChange={(e) =>
                          setDraftSettings((s) => ({ ...s, detailsButtonLabel: e.target.value }))
                        }
                        className="w-full h-9 px-3 rounded-lg border border-white/12 bg-black/40 text-xs text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-1">
                        Footer Copyright Text
                      </label>
                      <input
                        type="text"
                        maxLength={180}
                        value={draftSettings.footerCopyrightText}
                        onChange={(e) =>
                          setDraftSettings((s) => ({ ...s, footerCopyrightText: e.target.value }))
                        }
                        className="w-full h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-1">
                        Footer Note / Subtext
                      </label>
                      <input
                        type="text"
                        maxLength={180}
                        value={draftSettings.footerText}
                        onChange={(e) =>
                          setDraftSettings((s) => ({ ...s, footerText: e.target.value }))
                        }
                        className="w-full h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white"
                      />
                    </div>
                  </div>
                </section>

                {/* Colors, Fonts & Layout */}
                <section className="pt-6 border-t border-white/10 space-y-5">
                  <h3 className="text-sm font-semibold text-white">
                    5. Dark Surface Palette, Accent Color, Typography &amp; Layout
                  </h3>

                  <div className="space-y-3">
                    <span className="block text-xs font-medium text-zinc-400">
                      Dark Surface Preset
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {(
                        Object.keys(DARK_SURFACE_PRESETS) as Exclude<
                          DarkSurfacePreset,
                          'custom'
                        >[]
                      ).map((key) => {
                        const preset = DARK_SURFACE_PRESETS[key];
                        const active = draftSettings.darkSurfacePreset === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => applySurfacePreset(key)}
                            className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-medium cursor-pointer ${
                              active
                                ? 'border-white bg-white/10 text-white'
                                : 'border-white/12 text-zinc-300 hover:bg-white/[0.05]'
                            }`}
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-sm border border-white/25"
                              style={{ backgroundColor: preset.bg }}
                            />
                            <span>{preset.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                      <div className="flex items-center justify-between gap-3 p-3 rounded-lg border border-white/10 bg-black/30">
                        <label htmlFor="bg-color" className="text-xs text-zinc-300">
                          Background Hex
                        </label>
                        <input
                          id="bg-color"
                          type="color"
                          value={draftSettings.customBgColor}
                          onChange={(e) =>
                            setDraftSettings((s) => ({
                              ...s,
                              darkSurfacePreset: 'custom',
                              customBgColor: e.target.value,
                            }))
                          }
                          className="w-9 h-7 rounded cursor-pointer bg-transparent border-0"
                        />
                      </div>

                      <div className="flex items-center justify-between gap-3 p-3 rounded-lg border border-white/10 bg-black/30">
                        <label htmlFor="card-color" className="text-xs text-zinc-300">
                          Card Surface Hex
                        </label>
                        <input
                          id="card-color"
                          type="color"
                          value={draftSettings.customCardColor}
                          onChange={(e) =>
                            setDraftSettings((s) => ({
                              ...s,
                              darkSurfacePreset: 'custom',
                              customCardColor: e.target.value,
                            }))
                          }
                          className="w-9 h-7 rounded cursor-pointer bg-transparent border-0"
                        />
                      </div>

                      <div className="flex items-center justify-between gap-3 p-3 rounded-lg border border-white/10 bg-black/30">
                        <label htmlFor="accent-color" className="text-xs text-zinc-300">
                          Accent Hex
                        </label>
                        <input
                          id="accent-color"
                          type="color"
                          value={draftSettings.accentColor}
                          onChange={(e) =>
                            setDraftSettings((s) => ({ ...s, accentColor: e.target.value }))
                          }
                          className="w-9 h-7 rounded cursor-pointer bg-transparent border-0"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-xs text-zinc-400 mr-1">Quick Accents:</span>
                      {ACCENT_PRESETS.map((opt) => {
                        const selected =
                          draftSettings.accentColor.toLowerCase() === opt.color.toLowerCase();
                        return (
                          <button
                            key={opt.label}
                            type="button"
                            onClick={() =>
                              setDraftSettings((s) => ({ ...s, accentColor: opt.color }))
                            }
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${
                              selected
                                ? 'border-white bg-white/10 text-white'
                                : 'border-white/10 text-zinc-400 hover:text-white'
                            }`}
                          >
                            <span
                              className="w-3 h-3 rounded-sm flex items-center justify-center"
                              style={{ backgroundColor: opt.color }}
                            >
                              {selected && <Check className="w-2.5 h-2.5 text-white" />}
                            </span>
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-1">
                        Heading Font
                      </label>
                      <select
                        value={draftSettings.displayFont}
                        onChange={(e) =>
                          setDraftSettings((s) => ({
                            ...s,
                            displayFont: e.target.value as DisplayFontOption,
                          }))
                        }
                        className="w-full h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-xs text-white"
                      >
                        {DISPLAY_FONT_OPTIONS.map((f) => (
                          <option key={f} value={f} className="bg-zinc-900">
                            {f}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-1">
                        Body Font
                      </label>
                      <select
                        value={draftSettings.bodyFont}
                        onChange={(e) =>
                          setDraftSettings((s) => ({
                            ...s,
                            bodyFont: e.target.value as BodyFontOption,
                          }))
                        }
                        className="w-full h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-xs text-white"
                      >
                        {BODY_FONT_OPTIONS.map((f) => (
                          <option key={f} value={f} className="bg-zinc-900">
                            {f}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-1">
                        Desktop Columns
                      </label>
                      <select
                        value={draftSettings.gridColumns}
                        onChange={(e) =>
                          setDraftSettings((s) => ({
                            ...s,
                            gridColumns: Number(e.target.value) === 2 ? 2 : 3,
                          }))
                        }
                        className="w-full h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-xs text-white"
                      >
                        <option value={3} className="bg-zinc-900">
                          3 Columns
                        </option>
                        <option value={2} className="bg-zinc-900">
                          2 Columns
                        </option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-1">
                        Card Style &amp; Spacing
                      </label>
                      <div className="grid grid-cols-2 gap-1.5">
                        <select
                          aria-label="Card density"
                          value={draftSettings.cardDensity}
                          onChange={(e) =>
                            setDraftSettings((s) => ({
                              ...s,
                              cardDensity: e.target.value as CardDensity,
                            }))
                          }
                          className="h-10 px-2 rounded-lg border border-white/12 bg-black/40 text-xs text-white"
                        >
                          <option value="comfortable" className="bg-zinc-900">
                            Roomy
                          </option>
                          <option value="compact" className="bg-zinc-900">
                            Compact
                          </option>
                        </select>
                        <select
                          aria-label="Card corner radius"
                          value={draftSettings.cardRadius}
                          onChange={(e) =>
                            setDraftSettings((s) => ({
                              ...s,
                              cardRadius: e.target.value as CardRadius,
                            }))
                          }
                          className="h-10 px-2 rounded-lg border border-white/12 bg-black/40 text-xs text-white"
                        >
                          <option value="rounded" className="bg-zinc-900">
                            Rounded
                          </option>
                          <option value="sharp" className="bg-zinc-900">
                            Sharp
                          </option>
                          <option value="soft" className="bg-zinc-900">
                            Soft
                          </option>
                        </select>
                      </div>
                    </div>
                  </div>
                </section>

                <div className="pt-5 border-t border-white/10 flex items-center justify-end">
                  <button
                    type="submit"
                    disabled={busyAction || uploadingHero}
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                    className="px-6 py-2.5 text-sm font-semibold rounded-lg text-white hover:brightness-110 disabled:opacity-60 transition-all cursor-pointer"
                  >
                    {busyAction ? 'Saving...' : 'Save All Changes'}
                  </button>
                </div>
              </form>
            )}

            {/* TAB 4: PLAY PROTECT GUIDE */}
            {activeTab === 'guide' && (
              <form
                onSubmit={handleSaveCustomization}
                style={{ backgroundColor: 'var(--store-card)' }}
                className="border border-white/10 rounded-xl p-6 sm:p-7 space-y-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
                  <div>
                    <h2 className="font-display text-lg font-bold text-white">
                      English Installation Guide (Play Protect)
                    </h2>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Displayed immediately when visitors open Alozaf Store, explaining how to
                      proceed safely past Google Play Protect prompts.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={draftSettings.guideAutoOpen}
                    onClick={() =>
                      setDraftSettings((s) => ({ ...s, guideAutoOpen: !s.guideAutoOpen }))
                    }
                    style={
                      draftSettings.guideAutoOpen
                        ? { backgroundColor: 'var(--accent-primary)' }
                        : undefined
                    }
                    className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                      draftSettings.guideAutoOpen
                        ? 'border-transparent text-white'
                        : 'bg-white/[0.04] border-white/12 text-zinc-300'
                    }`}
                  >
                    Auto-open on Entry: {draftSettings.guideAutoOpen ? 'On' : 'Off'}
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Guide Title (English)
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={draftSettings.guideTitle}
                    onChange={(e) =>
                      setDraftSettings((s) => ({ ...s, guideTitle: e.target.value }))
                    }
                    className="w-full h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Play Protect Warning Explanation (English)
                  </label>
                  <textarea
                    rows={3}
                    required
                    maxLength={500}
                    value={draftSettings.guideWarningText}
                    onChange={(e) =>
                      setDraftSettings((s) => ({ ...s, guideWarningText: e.target.value }))
                    }
                    className="w-full p-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                  />
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-zinc-300">
                      Step-by-Step Instructions
                    </span>
                    {draftSettings.guideSteps.length < 8 && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraftSettings((s) => ({
                            ...s,
                            guideSteps: [...s.guideSteps, ''],
                          }))
                        }
                        className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add Step
                      </button>
                    )}
                  </div>

                  {draftSettings.guideSteps.map((step, index) => (
                    <div key={index} className="flex items-start gap-2.5">
                      <span className="w-6 h-10 flex items-center justify-center text-xs font-mono-num text-zinc-400 shrink-0">
                        {index + 1}.
                      </span>
                      <input
                        type="text"
                        required
                        maxLength={320}
                        value={step}
                        onChange={(e) => {
                          const next = [...draftSettings.guideSteps];
                          next[index] = e.target.value;
                          setDraftSettings((s) => ({ ...s, guideSteps: next }));
                        }}
                        placeholder={`Step ${index + 1}...`}
                        className="flex-1 h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                      />
                      {draftSettings.guideSteps.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraftSettings((s) => ({
                              ...s,
                              guideSteps: s.guideSteps.filter((_, i) => i !== index),
                            }))
                          }
                          aria-label={`Remove step ${index + 1}`}
                          className="h-10 px-2.5 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Dismiss Button Label
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={draftSettings.guideDismissLabel}
                    onChange={(e) =>
                      setDraftSettings((s) => ({ ...s, guideDismissLabel: e.target.value }))
                    }
                    className="w-full max-w-sm h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                  />
                </div>

                <div className="pt-5 border-t border-white/10 flex items-center justify-end">
                  <button
                    type="submit"
                    disabled={busyAction}
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                    className="px-6 py-2.5 text-sm font-semibold rounded-lg text-white hover:brightness-110 disabled:opacity-60 transition-all cursor-pointer"
                  >
                    {busyAction ? 'Saving...' : 'Save Installation Guide'}
                  </button>
                </div>
              </form>
            )}

            {/* TAB 5: ADMIN CREDENTIALS */}
            {activeTab === 'security' && (
              <form
                onSubmit={handleCredentialsSubmit}
                style={{ backgroundColor: 'var(--store-card)' }}
                className="border border-white/10 rounded-xl p-6 sm:p-7 space-y-5 max-w-xl"
              >
                <div className="pb-4 border-b border-white/10">
                  <h2 className="font-display text-lg font-bold text-white">
                    Admin Username &amp; Password
                  </h2>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Update the username and password used to unlock this Admin Studio via the
                    7-click brand trigger.
                  </p>
                </div>

                {envOverrideActive ? (
                  <div className="p-4 rounded-xl bg-amber-500/15 border border-amber-500/30 text-xs text-amber-200 leading-relaxed">
                    Credentials are currently managed by server environment variables.
                  </div>
                ) : (
                  <>
                    <div>
                      <label
                        htmlFor="cred-current-pass"
                        className="block text-xs font-semibold text-zinc-300 mb-1.5"
                      >
                        Current Password
                      </label>
                      <input
                        id="cred-current-pass"
                        type="password"
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cred-new-user"
                        className="block text-xs font-semibold text-zinc-300 mb-1.5"
                      >
                        New Username
                      </label>
                      <input
                        id="cred-new-user"
                        type="text"
                        required
                        minLength={2}
                        maxLength={60}
                        value={newUsername}
                        onChange={(e) => setNewUsername(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cred-new-pass"
                        className="block text-xs font-semibold text-zinc-300 mb-1.5"
                      >
                        New Password
                      </label>
                      <input
                        id="cred-new-pass"
                        type="password"
                        required
                        minLength={4}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="cred-confirm-pass"
                        className="block text-xs font-semibold text-zinc-300 mb-1.5"
                      >
                        Confirm New Password
                      </label>
                      <input
                        id="cred-confirm-pass"
                        type="password"
                        required
                        minLength={4}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-white/12 bg-black/40 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
                      />
                    </div>

                    <div className="pt-3 flex justify-end">
                      <button
                        type="submit"
                        disabled={busyAction}
                        style={{ backgroundColor: 'var(--accent-primary)' }}
                        className="px-5 py-2.5 text-sm font-semibold rounded-lg text-white hover:brightness-110 disabled:opacity-60 transition-all cursor-pointer"
                      >
                        {busyAction ? 'Updating...' : 'Update Credentials'}
                      </button>
                    </div>
                  </>
                )}
              </form>
            )}
          </main>
        </div>
      </div>

      <AppFormModal
        isOpen={formOpen}
        authToken={authToken}
        editingApp={editingApp}
        onClose={() => {
          setFormOpen(false);
          setEditingApp(null);
        }}
        onSave={handleSaveAppForm}
      />
    </div>
  );
}
