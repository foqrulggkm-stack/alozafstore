import { ShieldAlert, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { AppCategory, SiteSettings } from '../types/store';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  settings: SiteSettings;
  onSecretAdminTrigger: () => void;
  onOpenGuide: () => void;
  onNavigateSection: (section: 'discover' | 'featured' | AppCategory) => void;
}

export function Header({
  settings,
  onSecretAdminTrigger,
  onOpenGuide,
  onNavigateSection,
}: HeaderProps) {
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const clickCountRef = useRef(0);
  const clickTimerRef = useRef<number | null>(null);

  const showPromo =
    settings.promoBannerEnabled && settings.promoBannerText.trim().length > 0 && !bannerDismissed;

  function handleBrandClick() {
    clickCountRef.current += 1;
    if (clickTimerRef.current !== null) {
      window.clearTimeout(clickTimerRef.current);
    }

    if (clickCountRef.current >= 7) {
      clickCountRef.current = 0;
      clickTimerRef.current = null;
      onSecretAdminTrigger();
      return;
    }

    clickTimerRef.current = window.setTimeout(() => {
      clickCountRef.current = 0;
      clickTimerRef.current = null;
    }, 3500);
  }

  return (
    <div className="sticky top-0 z-40">
      {showPromo && (
        <div
          className="text-white px-4 h-9 flex items-center justify-center relative text-xs font-medium"
          style={{ backgroundColor: 'var(--accent-primary)' }}
        >
          <p className="truncate pr-8 text-center">{settings.promoBannerText}</p>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Dismiss announcement"
            className="absolute right-3 p-1 rounded hover:bg-white/15 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <header
        className="backdrop-blur-md border-b border-white/10"
        style={{ backgroundColor: 'color-mix(in srgb, var(--store-bg) 90%, transparent)' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark with secret 7-click Admin trigger */}
          <button
            type="button"
            onClick={handleBrandClick}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 rounded-lg py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] cursor-pointer select-none"
          >
            <BrandLogo className="w-8 h-8 shrink-0" />
            <span className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0">
              {settings.siteName}
            </span>
          </button>

          {/* Zone 2: Clean Single-Line Navigation Links (NO Admin link) */}
          <nav
            aria-label="Store sections"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400"
          >
            <button
              type="button"
              onClick={() => onNavigateSection('discover')}
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
            >
              {settings.navDiscoverLabel}
            </button>
            {settings.showFeaturedSection && (
              <button
                type="button"
                onClick={() => onNavigateSection('featured')}
                className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
              >
                {settings.navFeaturedLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigateSection('Games')}
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
            >
              {settings.navGamesLabel}
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('Tools')}
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
            >
              {settings.navToolsLabel}
            </button>
          </nav>

          {/* Zone 3: Single Primary Action — Reopen Play Protect Installation Guide */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOpenGuide}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg border border-white/12 bg-white/[0.05] text-zinc-100 hover:bg-white/[0.1] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{settings.guideButtonLabel}</span>
            </button>
          </div>
        </div>
      </header>
    </div>
  );
}
