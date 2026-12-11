import { ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { useEffect } from 'react';
import { SiteSettings } from '../types/store';

interface InstallGuideModalProps {
  isOpen: boolean;
  settings: SiteSettings;
  onClose: () => void;
}

export function InstallGuideModal({ isOpen, settings, onClose }: InstallGuideModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="play-protect-guide-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-[#121216] border border-white/12 rounded-2xl p-6 sm:p-7 shadow-2xl text-zinc-100"
        style={{ backgroundColor: 'var(--store-card)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border border-amber-500/30 bg-amber-500/15 text-amber-400"
              aria-hidden="true"
            >
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="play-protect-guide-title"
                className="font-display text-lg sm:text-xl font-bold text-white leading-snug"
              >
                {settings.guideTitle}
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Read before installing apps from {settings.siteName}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close installation guide"
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 p-4 rounded-xl bg-white/[0.04] border border-white/10 text-sm text-zinc-300 leading-relaxed">
          {settings.guideWarningText}
        </div>

        <ol className="mt-5 space-y-3">
          {settings.guideSteps.map((stepText, idx) => (
            <li
              key={idx}
              className="flex items-start gap-3.5 p-3.5 rounded-xl bg-black/30 border border-white/8"
            >
              <span
                className="w-6 h-6 rounded-md text-xs font-mono-num font-semibold flex items-center justify-center shrink-0 text-white mt-0.5"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                {idx + 1}
              </span>
              <p className="text-sm text-zinc-200 leading-relaxed">{stepText}</p>
            </li>
          ))}
        </ol>

        <div className="mt-6 pt-5 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-zinc-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>You can reopen this guide anytime from the top bar.</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 text-sm font-semibold rounded-lg text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            {settings.guideDismissLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
