import { Search, X } from 'lucide-react';
import { AppCategory, SiteSettings } from '../types/store';

interface HeroSectionProps {
  settings: SiteSettings;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedCategory: 'All' | AppCategory;
  onSelectCategory: (category: 'All' | AppCategory) => void;
  counts: {
    all: number;
    games: number;
    tools: number;
  };
}

export function HeroSection({
  settings,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onSelectCategory,
  counts,
}: HeroSectionProps) {
  const hasBannerImage = settings.heroImageUrl.trim().length > 0;
  const hasBannerCopy =
    settings.heroEyebrow.trim().length > 0 ||
    settings.heroTitle.trim().length > 0 ||
    settings.heroSubtitle.trim().length > 0;

  const showBannerBlock = settings.showHeroBanner && (hasBannerImage || hasBannerCopy);

  const searchAndFilterBar = (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full">
      <div className="relative flex-1">
        <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={settings.searchPlaceholder}
          aria-label="Search apps"
          className="w-full h-11 pl-10 pr-9 rounded-lg border border-white/12 bg-white/[0.04] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)] focus:border-transparent transition-shadow"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-zinc-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div
        role="tablist"
        aria-label="Category filter"
        className="inline-flex items-center p-1 bg-white/[0.04] border border-white/10 rounded-lg shrink-0 self-start sm:self-auto"
      >
        {(
          [
            { key: 'All', label: settings.filterAllLabel, count: counts.all },
            { key: 'Games', label: settings.filterGamesLabel, count: counts.games },
            { key: 'Tools', label: settings.filterToolsLabel, count: counts.tools },
          ] as const
        ).map((cat) => {
          const active = selectedCategory === cat.key;
          return (
            <button
              key={cat.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectCategory(cat.key)}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active ? 'bg-white/12 text-white shadow-xs' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {cat.label}{' '}
              <span className="font-mono-num text-xs opacity-70 ml-0.5">{cat.count}</span>
            </button>
          );
        })}
      </div>
    </div>
  );

  // When Admin disables or omits the Hero Banner, render ONLY the clean Search + Filter bar
  if (!showBannerBlock) {
    return (
      <section id="top" className="border-b border-white/10" style={{ backgroundColor: 'var(--store-bg)' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">{searchAndFilterBar}</div>
      </section>
    );
  }

  return (
    <section
      id="top"
      className="border-b border-white/10"
      style={{ backgroundColor: 'var(--store-bg)' }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12">
        <div
          className={
            hasBannerImage
              ? 'grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch'
              : 'max-w-3xl'
          }
        >
          <div className={`${hasBannerImage ? 'lg:col-span-7' : ''} flex flex-col justify-center`}>
            {settings.heroEyebrow.trim().length > 0 && (
              <p
                className="text-xs font-semibold tracking-wide mb-3"
                style={{ color: 'var(--accent-primary)' }}
              >
                {settings.heroEyebrow}
              </p>
            )}

            {settings.heroTitle.trim().length > 0 && (
              <h1 className="font-display text-[clamp(2rem,3.6vw,3.25rem)] font-bold tracking-tight leading-[1.1] text-white [text-wrap:balance] mb-4">
                {settings.heroTitle}
              </h1>
            )}

            {settings.heroSubtitle.trim().length > 0 && (
              <p className="text-base sm:text-lg text-zinc-300 leading-relaxed max-w-2xl mb-8">
                {settings.heroSubtitle}
              </p>
            )}

            <div className="max-w-2xl">{searchAndFilterBar}</div>
          </div>

          {hasBannerImage && (
            <div className="lg:col-span-5">
              <div
                className="h-56 sm:h-64 lg:h-full min-h-[240px] w-full rounded-xl overflow-hidden border border-white/12 relative"
                style={{ backgroundColor: 'var(--store-card)' }}
              >
                <img
                  src={settings.heroImageUrl}
                  alt={`${settings.siteName} banner`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
