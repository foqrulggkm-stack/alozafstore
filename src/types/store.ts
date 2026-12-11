export type AppCategory = 'Games' | 'Tools';

export type AppBadge = '' | 'Featured' | "Editor's Choice" | 'Popular' | 'New';

export type DarkSurfacePreset = 'obsidian' | 'midnight' | 'charcoal' | 'forest' | 'custom';

export type DisplayFontOption =
  | 'Bricolage Grotesque'
  | 'Outfit'
  | 'Archivo'
  | 'Plus Jakarta Sans'
  | 'Playfair Display';

export type BodyFontOption = 'Plus Jakarta Sans' | 'Manrope' | 'DM Sans';

export type CardDensity = 'comfortable' | 'compact';
export type CardRadius = 'sharp' | 'rounded' | 'soft';

export interface AppItem {
  id: string;
  name: string;
  category: AppCategory;
  installUrl: string;
  iconUrl: string;
  description: string;
  badge: AppBadge;
  version: string;
  developer: string;
  installCount: number;
}

export interface AppFormInput {
  name: string;
  category: AppCategory;
  installUrl: string;
  iconUrl: string;
  description: string;
  badge: AppBadge;
  version: string;
  developer: string;
}

export interface SiteSettings {
  // Branding & Top Bar Labels
  siteName: string;
  navDiscoverLabel: string;
  navFeaturedLabel: string;
  navGamesLabel: string;
  navToolsLabel: string;
  guideButtonLabel: string;

  // Announcement / Promo Banner
  promoBannerEnabled: boolean;
  promoBannerText: string;

  // Hero Banner (Optional, disabled by default)
  showHeroBanner: boolean;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImageUrl: string;
  searchPlaceholder: string;

  // Filter & Card Labels
  filterAllLabel: string;
  filterGamesLabel: string;
  filterToolsLabel: string;
  installButtonLabel: string;
  detailsButtonLabel: string;

  // Section Controls & Headings
  showFeaturedSection: boolean;
  featuredSectionTitle: string;
  gamesSectionTitle: string;
  toolsSectionTitle: string;
  footerCopyrightText: string;
  footerText: string;

  // Immediate English Play Protect Installation Guide
  guideAutoOpen: boolean;
  guideTitle: string;
  guideWarningText: string;
  guideSteps: string[];
  guideDismissLabel: string;

  // Dark Theme, Colors, Fonts & Layout
  darkSurfacePreset: DarkSurfacePreset;
  customBgColor: string;
  customCardColor: string;
  accentColor: string;
  displayFont: DisplayFontOption;
  bodyFont: BodyFontOption;
  gridColumns: 2 | 3;
  cardDensity: CardDensity;
  cardRadius: CardRadius;
}
