interface FashionGarmentVisualProps {
  motif: string;
  title: string;
  accentHex?: string;
  className?: string;
}

export function FashionGarmentVisual({
  motif,
  title,
  accentHex = '#141413',
  className = '',
}: FashionGarmentVisualProps) {
  const renderSilhouette = () => {
    switch (motif) {
      case 'jacket':
        return (
          <g stroke="currentColor" strokeWidth="1.4" fill="none">
            <path d="M84 34 L106 24 L134 24 L156 34 L182 54 L170 112 L152 108 L152 156 L88 156 L88 108 L70 112 L58 54 Z" />
            <path d="M106 24 L120 48 L134 24" />
            <line x1="120" y1="48" x2="120" y2="156" />
            <circle cx="115" cy="76" r="2" fill="currentColor" />
            <circle cx="115" cy="96" r="2" fill="currentColor" />
            <circle cx="115" cy="116" r="2" fill="currentColor" />
          </g>
        );
      case 'dress':
        return (
          <g stroke="currentColor" strokeWidth="1.4" fill="none">
            <path d="M98 26 L120 42 L142 26 L154 44 L142 74 L168 156 L72 156 L98 74 L86 44 Z" />
            <path d="M98 74 L142 74" strokeDasharray="3 3" />
            <path d="M108 74 L100 156 M132 74 L140 156" strokeWidth="0.9" />
          </g>
        );
      case 'coord':
        return (
          <g stroke="currentColor" strokeWidth="1.4" fill="none">
            <path d="M94 26 L146 26 L156 54 L144 86 L96 86 L84 54 Z" />
            <path d="M96 92 L144 92 L154 156 L126 156 L120 116 L114 156 L86 156 Z" />
          </g>
        );
      case 'kids_set':
      case 'kids_kurta':
        return (
          <g stroke="currentColor" strokeWidth="1.4" fill="none">
            <path d="M96 36 L144 36 L160 56 L148 94 L138 92 L138 144 L102 144 L102 92 L92 94 L80 56 Z" />
            <line x1="120" y1="36" x2="120" y2="74" />
            <path d="M102 144 L138 144" strokeDasharray="3 3" />
          </g>
        );
      case 'shirt':
        return (
          <g stroke="currentColor" strokeWidth="1.4" fill="none">
            <path d="M88 30 L106 24 L120 34 L134 24 L152 30 L176 54 L164 108 L150 104 L150 154 L90 154 L90 104 L76 108 L64 54 Z" />
            <line x1="120" y1="34" x2="120" y2="154" />
            <rect x="98" y="64" width="14" height="16" strokeWidth="1" />
            <rect x="128" y="64" width="14" height="16" strokeWidth="1" />
          </g>
        );
      default:
        return (
          <g stroke="currentColor" strokeWidth="1.4" fill="none">
            <path d="M90 26 L108 22 L120 34 L132 22 L150 26 L176 52 L164 110 L150 106 L150 158 L90 158 L90 106 L76 110 L64 52 Z" />
            <line x1="120" y1="34" x2="120" y2="82" />
            <line x1="90" y1="138" x2="150" y2="138" strokeDasharray="3 3" />
          </g>
        );
    }
  };

  return (
    <div
      className={`w-full h-full flex flex-col items-center justify-center bg-[#F3F2EF] dark:bg-[#191B20] p-6 select-none relative overflow-hidden ${className}`}
    >
      <svg
        viewBox="0 0 240 180"
        className="w-4/5 max-w-[210px] text-stone-800 dark:text-stone-200"
        aria-label={title}
      >
        {renderSilhouette()}
      </svg>
      <div className="mt-2 flex items-center gap-2 text-[10px] font-mono-tabular tracking-widest uppercase text-stone-500 dark:text-stone-400">
        <span
          className="w-2 h-2 rounded-full border border-black/15"
          style={{ backgroundColor: accentHex }}
        />
        <span>SL Enterprises · Shauq Libaas</span>
      </div>
    </div>
  );
}
