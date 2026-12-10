import { useState } from 'react';

interface ProductVisualProps {
  imageUrl?: string;
  visualKind?: 'photo' | 'blueprint_vase' | 'blueprint_speaker';
  alt: string;
  className?: string;
}

export function ProductVisual({
  imageUrl,
  visualKind = 'photo',
  alt,
  className = '',
}: ProductVisualProps) {
  const [failed, setFailed] = useState(false);

  if (visualKind === 'photo' && imageUrl && !failed) {
    return (
      <img
        src={imageUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  if (visualKind === 'blueprint_speaker') {
    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center bg-[#ECEAE4] dark:bg-[#191B20] p-6 select-none ${className}`}
      >
        <svg
          viewBox="0 0 240 180"
          className="w-4/5 max-w-[200px] text-stone-700 dark:text-stone-300"
          fill="none"
          aria-label={alt}
        >
          <rect x="44" y="20" width="152" height="140" rx="6" stroke="currentColor" strokeWidth="1.5" />
          <rect x="54" y="30" width="132" height="120" rx="3" stroke="currentColor" strokeWidth="0.75" strokeDasharray="3 3" />
          <circle cx="120" cy="68" r="22" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="120" cy="68" r="7" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="120" cy="118" r="30" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="120" cy="118" r="14" stroke="currentColor" strokeWidth="1" />
          <line x1="20" y1="20" x2="36" y2="20" stroke="currentColor" strokeWidth="0.8" />
          <line x1="20" y1="160" x2="36" y2="160" stroke="currentColor" strokeWidth="0.8" />
          <line x1="28" y1="20" x2="28" y2="160" stroke="currentColor" strokeWidth="0.8" />
        </svg>
        <span className="mt-2 text-[11px] font-mono-tabular tracking-wider text-stone-500 dark:text-stone-400">
          ACOUSTIC SCHEMATIC · 6061-AL
        </span>
      </div>
    );
  }

  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center bg-[#EDEAE3] dark:bg-[#191B20] p-6 select-none ${className}`}
    >
      <svg
        viewBox="0 0 240 180"
        className="w-4/5 max-w-[200px] text-stone-700 dark:text-stone-300"
        fill="none"
        aria-label={alt}
      >
        <path
          d="M90 28 H150 L158 58 C164 85 164 122 150 152 H90 C76 122 76 85 82 58 Z"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <line x1="98" y1="34" x2="98" y2="148" stroke="currentColor" strokeWidth="0.75" />
        <line x1="112" y1="34" x2="112" y2="148" stroke="currentColor" strokeWidth="0.75" />
        <line x1="128" y1="34" x2="128" y2="148" stroke="currentColor" strokeWidth="0.75" />
        <line x1="142" y1="34" x2="142" y2="148" stroke="currentColor" strokeWidth="0.75" />
        <ellipse cx="120" cy="28" rx="30" ry="5" stroke="currentColor" strokeWidth="1.2" />
      </svg>
      <span className="mt-2 text-[11px] font-mono-tabular tracking-wider text-stone-500 dark:text-stone-400">
        ARCHIVAL EDITION · MAKRANA STONE
      </span>
    </div>
  );
}
