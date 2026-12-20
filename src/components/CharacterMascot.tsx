import { useState } from 'react';
import { Cloud, Leaf, Sun, Compass } from 'lucide-react';
import { CHARACTER_ASSETS } from '../lib/api';

export type CharacterKey = 'foggy' | 'airi' | 'sunny' | 'dhundhu';

const CHARACTER_CONFIG: Record<
  CharacterKey,
  { name: string; role: string; src: string; bg: string; icon: typeof Cloud }
> = {
  foggy: {
    name: 'Foggy',
    role: 'Fog & Visibility Buddy',
    src: CHARACTER_ASSETS.foggy,
    bg: '#EBF5FF',
    icon: Cloud,
  },
  airi: {
    name: 'Airi',
    role: 'Air Quality Companion',
    src: CHARACTER_ASSETS.airi,
    bg: '#E6FAF5',
    icon: Leaf,
  },
  sunny: {
    name: 'Sunny',
    role: 'Weather & Temp Guide',
    src: CHARACTER_ASSETS.sunny,
    bg: '#EBF3FF',
    icon: Sun,
  },
  dhundhu: {
    name: 'Dhundhu',
    role: 'Winter Commute Assistant',
    src: CHARACTER_ASSETS.dhundhu,
    bg: '#F0EEFF',
    icon: Compass,
  },
};

export function CharacterMascot({
  character,
  size = 'md',
  animated = true,
  className = '',
  ringed = true,
  altOverride,
}: {
  character: CharacterKey;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  animated?: boolean;
  className?: string;
  ringed?: boolean;
  altOverride?: string;
}) {
  const [failed, setFailed] = useState(false);
  const cfg = CHARACTER_CONFIG[character];
  const FallbackIcon = cfg.icon;

  const sizeClass =
    size === 'xs'
      ? 'w-11 h-11 rounded-xl'
      : size === 'sm'
      ? 'w-14 h-14 rounded-2xl'
      : size === 'md'
      ? 'w-20 h-20 rounded-2xl'
      : size === 'lg'
      ? 'w-28 h-28 rounded-3xl'
      : 'w-40 h-40 md:w-48 md:h-48 rounded-[2rem]';

  return (
    <div
      style={{ backgroundColor: cfg.bg }}
      className={`relative shrink-0 overflow-hidden select-none ${sizeClass} ${
        ringed ? 'border-2 border-[#0F1D36] shadow-[3px_3px_0_#0F1D36]' : ''
      } ${animated ? 'animate-mascot-bob' : ''} ${className}`}
    >
      {!failed ? (
        <img
          src={cfg.src}
          alt={altOverride || `${cfg.name} — ${cfg.role}`}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center text-[#0F1D36]">
          <FallbackIcon className="w-1/2 h-1/2 opacity-80" />
          <span className="text-[11px] font-bold mt-1">{cfg.name}</span>
        </div>
      )}
    </div>
  );
}
