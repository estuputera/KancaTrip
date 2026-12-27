interface KancaLogoProps {
  tone?: 'dark' | 'light';
  size?: 'md' | 'lg';
  className?: string;
  tripColorClass?: string;
}

/**
 * Pure text-only wordmark for Kanca Trip.
 * High-contrast Bricolage Grotesque typography with crisp color split and tight tracking.
 */
export function KancaLogo({
  tone = 'dark',
  size = 'md',
  className = '',
  tripColorClass,
}: KancaLogoProps) {
  const isLight = tone === 'light';
  const textSize = size === 'lg' ? 'text-[28px] sm:text-[32px]' : 'text-[23px] sm:text-[26px]';

  return (
    <span
      className={`inline-flex items-baseline leading-none shrink-0 whitespace-nowrap select-none ${className}`}
    >
      <span
        className={`font-editorial font-extrabold ${textSize} tracking-[-0.045em] transition-colors duration-200 ${
          isLight
            ? 'text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.55)]'
            : 'text-[#0f172a]'
        }`}
      >
        Kanca
      </span>
      <span
        className={`font-editorial font-bold ${textSize} tracking-[-0.035em] ml-[0.18em] transition-colors duration-200 ${
          tripColorClass ??
          (isLight
            ? 'text-[#7dd3fc] drop-shadow-[0_2px_12px_rgba(0,0,0,0.55)]'
            : 'text-[#0369a1]')
        }`}
      >
        Trip
      </span>
      <sup
        className={`text-[10px] font-sans font-bold ml-0.5 align-super ${
          isLight ? 'text-white/85' : 'text-[#0f172a]/75'
        }`}
      >
        ®
      </sup>
    </span>
  );
}
