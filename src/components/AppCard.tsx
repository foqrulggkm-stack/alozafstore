import { ArrowUpRight, Info } from 'lucide-react';
import { motion } from 'motion/react';
import { AppItem, CardDensity, CardRadius } from '../types/store';
import { AppIcon } from './AppIcon';

interface AppCardProps {
  app: AppItem;
  installLabel: string;
  detailsLabel: string;
  density: CardDensity;
  radius: CardRadius;
  onInstall: (app: AppItem) => void;
  onViewDetails: (app: AppItem) => void;
}

export function AppCard({
  app,
  installLabel,
  detailsLabel,
  density,
  radius,
  onInstall,
  onViewDetails,
}: AppCardProps) {
  const hasDescription = app.description.trim().length > 0;
  const radiusClass =
    radius === 'sharp' ? 'rounded-md' : radius === 'soft' ? 'rounded-2xl' : 'rounded-xl';
  const paddingClass = density === 'compact' ? 'p-4' : 'p-5';

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      style={{ backgroundColor: 'var(--store-card)' }}
      className={`group border border-white/10 ${radiusClass} ${paddingClass} flex flex-col transition-transform duration-150 ease-out hover:-translate-y-0.5 hover:border-white/20 relative`}
    >
      {/* Top Row: Icon + Title + Clean Unboxed Metadata */}
      <div className="flex items-start gap-4">
        <AppIcon name={app.name} iconUrl={app.iconUrl} category={app.category} size="md" />

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-semibold text-white truncate">{app.name}</h3>
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-zinc-400">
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

          {app.developer && (
            <p className="mt-1 text-xs text-zinc-500 truncate">{app.developer}</p>
          )}
        </div>
      </div>

      {/* Optional Description — gracefully omitted if blank */}
      {hasDescription && (
        <p className="mt-4 text-sm text-zinc-300 leading-relaxed line-clamp-2">
          {app.description}
        </p>
      )}

      {/* Action Footer anchored cleanly to bottom */}
      <div className="mt-auto pt-5 flex items-center gap-2.5">
        <a
          href={app.installUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onInstall(app)}
          style={{ backgroundColor: 'var(--accent-primary)' }}
          className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg text-white hover:brightness-110 transition-all whitespace-nowrap min-h-[40px]"
        >
          <span>{installLabel}</span>
          <ArrowUpRight className="w-4 h-4 shrink-0" />
        </a>

        {hasDescription && (
          <button
            type="button"
            onClick={() => onViewDetails(app)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-sm font-medium rounded-lg border border-white/12 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.09] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            <Info className="w-4 h-4 shrink-0" />
            <span>{detailsLabel}</span>
          </button>
        )}
      </div>
    </motion.article>
  );
}
