import React, { useId } from 'react';

interface DexoraLogoProps {
  size?: 'nav' | 'sm' | 'md' | 'lg' | 'xl';
  tone?: 'dark' | 'light';
  showWordmark?: boolean;
  className?: string;
}

const MARK_SIZE_MAP = {
  nav: 'h-7 sm:h-8',
  sm: 'h-7',
  md: 'h-9 sm:h-10',
  lg: 'h-11 sm:h-12',
  xl: 'h-14 sm:h-16',
} as const;

const TITLE_SIZE_MAP = {
  nav: 'text-[14px] sm:text-[16px] tracking-[0.16em]',
  sm: 'text-[14px] tracking-[0.16em]',
  md: 'text-[17px] sm:text-[19px] tracking-[0.17em]',
  lg: 'text-[20px] sm:text-[22px] tracking-[0.18em]',
  xl: 'text-[24px] sm:text-[28px] tracking-[0.18em]',
} as const;

const SUBTITLE_SIZE_MAP = {
  nav: 'text-[8px] sm:text-[8.5px] tracking-[0.42em]',
  sm: 'text-[8px] tracking-[0.42em]',
  md: 'text-[9px] sm:text-[10px] tracking-[0.46em]',
  lg: 'text-[10px] sm:text-[11px] tracking-[0.48em]',
  xl: 'text-[11px] sm:text-[13px] tracking-[0.5em]',
} as const;

export const DexoraLogo: React.FC<DexoraLogoProps> = ({
  size = 'md',
  tone = 'dark',
  showWordmark = true,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const isDarkInk = tone === 'dark';

  const primaryGradId = `dexora-primary-${uid}`;
  const bevelGradId = `dexora-bevel-${uid}`;
  const accentGradId = `dexora-accent-${uid}`;

  return (
    <span
      className={`inline-flex items-center gap-2.5 sm:gap-3.5 min-w-0 max-w-full shrink-0 select-none ${className}`}
    >
      {/* Standalone Precision-Engineered Vector DS Symbol (Transparent Background) */}
      <svg
        viewBox="0 0 232 96"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={`${MARK_SIZE_MAP[size]} w-auto shrink-0`}
      >
        <defs>
          {isDarkInk ? (
            <>
              <linearGradient
                id={primaryGradId}
                x1="16"
                y1="8"
                x2="210"
                y2="88"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#171923" />
                <stop offset="55%" stopColor="#090B10" />
                <stop offset="100%" stopColor="#262A3B" />
              </linearGradient>
              <linearGradient
                id={bevelGradId}
                x1="40"
                y1="10"
                x2="195"
                y2="80"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#D5D8E0" />
                <stop offset="50%" stopColor="#9DA4B5" />
                <stop offset="100%" stopColor="#171923" stopOpacity="0.65" />
              </linearGradient>
            </>
          ) : (
            <>
              <linearGradient
                id={primaryGradId}
                x1="16"
                y1="8"
                x2="210"
                y2="88"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#F1F2F5" />
                <stop offset="52%" stopColor="#D5D8E0" />
                <stop offset="100%" stopColor="#A6ACBD" />
              </linearGradient>
              <linearGradient
                id={bevelGradId}
                x1="40"
                y1="10"
                x2="195"
                y2="80"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="60%" stopColor="#F1F2F5" />
                <stop offset="100%" stopColor="#D5D8E0" />
              </linearGradient>
            </>
          )}
          <linearGradient
            id={accentGradId}
            x1="56"
            y1="42"
            x2="144"
            y2="55"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#2455E8" />
            <stop offset="100%" stopColor={isDarkInk ? '#171923' : '#D5D8E0'} />
          </linearGradient>
        </defs>

        {/* Upper Speed Accent Tick */}
        <path
          d="M62 13H85L89 18H66L62 13Z"
          fill={`url(#${bevelGradId})`}
        />

        {/* Refined Interlocking S Ribbon */}
        <path
          d="M110 27H56C34 27 34 59 56 59H101C113 59 113 74 97 74H16L33 88H98L144 51L127 42H61C51 42 51 38 61 38H120L110 27Z"
          fill={`url(#${primaryGradId})`}
        />

        {/* Metallic Top Facet on S */}
        <path
          d="M110 27H56C43 27 38 35 38 43C41 34 48 31 58 31H114L110 27Z"
          fill={`url(#${bevelGradId})`}
          opacity={isDarkInk ? '0.65' : '0.92'}
        />

        {/* Subtle Cobalt Precision Edge on S Spine */}
        <path
          d="M61 42H127L144 51L139 55L125 46H59C54 46 52 44 52 41C54 42 57 42 61 42Z"
          fill={`url(#${accentGradId})`}
          opacity="0.82"
        />

        {/* Swept Architectural D Arch */}
        <path
          d="M92 8H148C192 8 206 27 206 48C206 69 192 88 148 88H114L130 75H146C172 75 180 62 180 48C180 34 172 21 146 21H108L92 8Z"
          fill={`url(#${primaryGradId})`}
        />

        {/* Metallic Platinum Ridge on D Arch */}
        <path
          d="M92 8H148C188 8 203 24 205 42C200 26 183 13 147 13H98L92 8Z"
          fill={`url(#${bevelGradId})`}
          opacity={isDarkInk ? '0.6' : '0.95'}
        />

        {/* Outer Right Tapered Fin */}
        <path
          d="M209 45.5L228 48L209 50.5V45.5Z"
          fill={`url(#${bevelGradId})`}
        />
      </svg>

      {/* Integrated Stacked Geometric Wordmark (DEXORA dominant, STUDIO cleanly beneath) */}
      {showWordmark && (
        <span className="inline-flex flex-col items-start justify-center leading-none min-w-0">
          <span
            className={`font-sans font-extrabold uppercase whitespace-nowrap leading-none ${TITLE_SIZE_MAP[size]} ${
              isDarkInk ? 'text-[#090B10]' : 'text-[#F1F2F5]'
            }`}
          >
            DEXORA
          </span>
          <span
            className={`font-sans font-semibold uppercase whitespace-nowrap leading-none mt-1 ${SUBTITLE_SIZE_MAP[size]} ${
              isDarkInk ? 'text-[#171923]/75' : 'text-[#D5D8E0]/85'
            }`}
          >
            STUDIO
          </span>
        </span>
      )}
    </span>
  );
};
