import { AppItem, DarkSurfacePreset, SiteSettings } from '../types/store';

export const DARK_SURFACE_PRESETS: Record<
  Exclude<DarkSurfacePreset, 'custom'>,
  { label: string; bg: string; card: string }
> = {
  obsidian: { label: 'Obsidian Black', bg: '#09090B', card: '#121216' },
  midnight: { label: 'Midnight Slate', bg: '#0B1120', card: '#131C31' },
  charcoal: { label: 'Carbon Graphite', bg: '#101114', card: '#191B20' },
  forest: { label: 'Deep Pine', bg: '#07110E', card: '#0E1C17' },
};

export const ACCENT_PRESETS = [
  { label: 'Cobalt', color: '#3B82F6' },
  { label: 'Emerald', color: '#10B981' },
  { label: 'Crimson', color: '#EF4444' },
  { label: 'Amber', color: '#F59E0B' },
  { label: 'Sky Steel', color: '#0EA5E9' },
];

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  siteName: 'Alozaf Store',
  navDiscoverLabel: 'Discover',
  navFeaturedLabel: 'Featured',
  navGamesLabel: 'Games',
  navToolsLabel: 'Tools',
  guideButtonLabel: 'Install Guide',

  promoBannerEnabled: true,
  promoBannerText:
    'Curated Dark-Mode Releases — Verified games and essential tools ready for instant download.',

  showHeroBanner: false,
  heroEyebrow: '',
  heroTitle: '',
  heroSubtitle: '',
  heroImageUrl: '',
  searchPlaceholder: 'Search apps, games, or developers...',

  filterAllLabel: 'All',
  filterGamesLabel: 'Games',
  filterToolsLabel: 'Tools',
  installButtonLabel: 'Install',
  detailsButtonLabel: 'Details',

  showFeaturedSection: true,
  featuredSectionTitle: "Featured & Editor's Choice",
  gamesSectionTitle: 'Curated Games',
  toolsSectionTitle: 'Essential Tools',
  footerCopyrightText: 'Curated games and essential tools, ready to install.',
  footerText: 'All rights reserved.',

  guideAutoOpen: true,
  guideTitle: 'Important Installation Guide (Google Play Protect)',
  guideWarningText:
    'Because apps on Alozaf Store are distributed directly rather than through the standard Play Store, Android may display a Google Play Protect warning ("Blocked by Play Protect" or "Unsafe app blocked") during installation. Follow these steps to install safely:',
  guideSteps: [
    'Tap the Install button on any app in Alozaf Store to download its installer package.',
    'Open the downloaded file on your device. If a Google Play Protect popup appears, tap "More details" (do not tap "Got it").',
    'Select "Install anyway" to confirm and allow the installation to continue.',
    'Wait a moment for installation to complete, then launch the app directly from your home screen.',
  ],
  guideDismissLabel: 'I Understand, Open Store',

  darkSurfacePreset: 'obsidian',
  customBgColor: '#09090B',
  customCardColor: '#121216',
  accentColor: '#3B82F6',
  displayFont: 'Bricolage Grotesque',
  bodyFont: 'Plus Jakarta Sans',
  gridColumns: 3,
  cardDensity: 'comfortable',
  cardRadius: 'rounded',
};

export const DEFAULT_STARTER_APPS: AppItem[] = [
  {
    id: 'chronos-focus',
    name: 'Chronos Focus',
    category: 'Tools',
    installUrl: 'https://alozaf.example.com/install/chronos-focus',
    iconUrl: '/src/assets/images/icon_chronos_focus_1796893471377.jpg',
    description:
      'Precision deep-work timer and session planner engineered for distraction-free coding, writing, and design sprints. Includes adaptive break intervals and keyboard-first controls.',
    badge: "Editor's Choice",
    version: '2.4.0',
    developer: 'Northline Labs',
    installCount: 18450,
  },
  {
    id: 'vectra-studio',
    name: 'Vectra Studio',
    category: 'Tools',
    installUrl: 'https://alozaf.example.com/install/vectra-studio',
    iconUrl: '/src/assets/images/icon_vectra_studio_1796893473240.jpg',
    description:
      'Lightweight vector illustration and interface prototyping workspace with GPU-accelerated canvas rendering, clean SVG export, and precision grid snapping.',
    badge: 'Featured',
    version: '3.1.2',
    developer: 'Vectra Works',
    installCount: 12900,
  },
  {
    id: 'starfall-tactics',
    name: 'Starfall Tactics',
    category: 'Games',
    installUrl: 'https://alozaf.example.com/install/starfall-tactics',
    iconUrl: '/src/assets/images/icon_starfall_tactics_1796893475082.jpg',
    description:
      'Turn-based isometric citadel strategy where terrain elevation, supply lines, and squad positioning decide every siege across 24 handcrafted campaigns.',
    badge: "Editor's Choice",
    version: '1.8.0',
    developer: 'Ironhelm Interactive',
    installCount: 29800,
  },
  {
    id: 'drift-horizon',
    name: 'Drift Horizon',
    category: 'Games',
    installUrl: 'https://alozaf.example.com/install/drift-horizon',
    iconUrl: '/src/assets/images/icon_drift_horizon_1796893473182.jpg',
    description:
      'Arcade-precision motorsport racer featuring responsive tire physics, dynamic weather circuits, and ghost time-trial runs.',
    badge: 'Popular',
    version: '4.0.1',
    developer: 'Apex Telemetry',
    installCount: 24100,
  },
  {
    id: 'vault-notes',
    name: 'Vault Notes',
    category: 'Tools',
    installUrl: 'https://alozaf.example.com/install/vault-notes',
    iconUrl: '/src/assets/images/icon_vault_notes_1796893473740.jpg',
    description:
      'Local-first encrypted markdown notebook with instant backlinks, command palette navigation, and clean PDF export.',
    badge: 'Popular',
    version: '1.5.4',
    developer: 'Stillwater Studio',
    installCount: 15600,
  },
  {
    id: 'orbit-grid',
    name: 'Orbit Grid',
    category: 'Games',
    installUrl: 'https://alozaf.example.com/install/orbit-grid',
    iconUrl: '',
    description: '',
    badge: 'New',
    version: '1.0.2',
    developer: 'Meridian Play',
    installCount: 8400,
  },
];
