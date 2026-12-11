import { useEffect, useState } from 'react';
import { Gamepad2, Wrench } from 'lucide-react';
import { AppCategory } from '../types/store';

interface AppIconProps {
  name: string;
  iconUrl?: string;
  category: AppCategory;
  size?: 'sm' | 'md' | 'lg';
}

const FALLBACK_PALETTES = [
  'from-zinc-800 to-zinc-950 text-zinc-100',
  'from-blue-600 to-indigo-900 text-white',
  'from-emerald-600 to-teal-900 text-white',
  'from-amber-600 to-orange-900 text-white',
  'from-rose-600 to-red-900 text-white',
];

function getPaletteForName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return FALLBACK_PALETTES[Math.abs(hash) % FALLBACK_PALETTES.length];
}

export function AppIcon({ name, iconUrl, category, size = 'md' }: AppIconProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [iconUrl]);

  const sizeClasses =
    size === 'sm'
      ? 'w-10 h-10 rounded-lg'
      : size === 'lg'
        ? 'w-20 h-20 rounded-2xl'
        : 'w-14 h-14 rounded-xl';

  const iconGlyphSize = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-8 h-8' : 'w-6 h-6';

  const trimmedUrl = iconUrl?.trim() || '';
  const showImage = Boolean(trimmedUrl) && !imgFailed;

  if (showImage) {
    return (
      <div
        className={`${sizeClasses} shrink-0 overflow-hidden bg-zinc-900 border border-white/12`}
      >
        <img
          src={trimmedUrl}
          alt={`${name} app icon`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const palette = getPaletteForName(name);
  const initial = name.trim().charAt(0).toUpperCase() || 'A';

  return (
    <div
      className={`${sizeClasses} shrink-0 bg-gradient-to-br ${palette} flex items-center justify-center relative overflow-hidden border border-white/12`}
      aria-label={`${name} icon`}
    >
      {category === 'Games' ? (
        <Gamepad2 className={`${iconGlyphSize} opacity-90`} />
      ) : (
        <Wrench className={`${iconGlyphSize} opacity-90`} />
      )}
      <span className="sr-only">{initial}</span>
    </div>
  );
}
