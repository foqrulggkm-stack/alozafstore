import { ArrowUpRight, X } from 'lucide-react';
import { useEffect } from 'react';
import { AppItem } from '../types/store';
import { AppIcon } from './AppIcon';

interface AppDetailModalProps {
  app: AppItem | null;
  installLabel: string;
  onInstall: (app: AppItem) => void;
  onClose: () => void;
}

export function AppDetailModal({ app, installLabel, onInstall, onClose }: AppDetailModalProps) {
  useEffect(() => {
    if (!app) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [app, onClose]);

  if (!app) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-detail-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg border border-white/12 rounded-2xl p-6 sm:p-7 shadow-2xl text-zinc-100"
        style={{ backgroundColor: 'var(--store-card)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0">
            <AppIcon name={app.name} iconUrl={app.iconUrl} category={app.category} size="lg" />
            <div className="min-w-0">
              <h2
                id="app-detail-title"
                className="font-display text-xl font-bold text-white truncate"
              >
                {app.name}
              </h2>
              {app.developer && (
                <p className="text-sm text-zinc-400 mt-0.5">{app.developer}</p>
              )}
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-zinc-400">
                <span className="font-medium text-zinc-200">{app.category}</span>
                {app.badge && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium" style={{ color: 'var(--accent-primary)' }}>
                      {app.badge}
                    </span>
                  </>
                )}

                {app.version && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">v{app.version}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {app.description.trim().length > 0 && (
          <div className="mt-6 pt-5 border-t border-white/10">
            <h3 className="text-xs font-semibold tracking-wide text-zinc-400 mb-2">
              About this {app.category === 'Games' ? 'game' : 'tool'}
            </h3>
            <p className="text-sm sm:text-base text-zinc-300 leading-relaxed whitespace-pre-line">
              {app.description}
            </p>
          </div>
        )}

        <div className="mt-6 pt-5 border-t border-white/10 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-sm font-medium rounded-lg border border-white/12 text-zinc-300 hover:bg-white/10 transition-colors cursor-pointer"
          >
            Close
          </button>
          <a
            href={app.installUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onInstall(app)}
            style={{ backgroundColor: 'var(--accent-primary)' }}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg text-white hover:brightness-110 transition-all"
          >
            <span>{installLabel}</span>
            <ArrowUpRight className="w-4 h-4" />
          </a>
        </div>
      </div>
    </div>
  );
}
