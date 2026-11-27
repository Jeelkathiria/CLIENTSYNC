import React from 'react';

/**
 * ClientSync Brand Logo
 * 
 * An original circular C-shaped synchronization symbol communicating:
 * - Continuous data movement & synchronization
 * - Orbital connectivity & flow
 * - Precision engineering
 * 
 * Props:
 * - variant: 'dark' (default for dark theme) | 'light' (for light surfaces) | 'monochrome'
 * - showWordmark: boolean (default true)
 * - size: 'sm' | 'md' | 'lg' | 'xl' | number
 * - className: custom styling
 */
export function ClientSyncIcon({
  size = 32,
  variant = 'dark',
  className = '',
}) {
  const dimension = typeof size === 'number' ? size : size === 'sm' ? 24 : size === 'md' ? 32 : size === 'lg' ? 40 : 48;

  // Colors
  const isLight = variant === 'light';
  const strokeColor = isLight ? '#101C2C' : '#FFFFFF';
  const tealPrimary = '#20B8A5';
  const emeraldGlow = '#16D6A0';

  return (
    <svg
      width={dimension}
      height={dimension}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`inline-block flex-shrink-0 transition-transform ${className}`}
      aria-label="ClientSync Symbol"
    >
      <defs>
        {/* Continuous flow gradient */}
        <linearGradient id="csSyncGrad" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={emeraldGlow} />
          <stop offset="50%" stopColor={tealPrimary} />
          <stop offset="100%" stopColor="#109B8B" />
        </linearGradient>

        {/* Glow filter for dark backgrounds */}
        <filter id="csGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="0" stdDeviation="2.5" floodColor={emeraldGlow} floodOpacity="0.45" />
        </filter>
      </defs>

      {/* Background soft aperture container */}
      <circle
        cx="24"
        cy="24"
        r="22"
        fill={isLight ? '#F4F6F8' : '#0B1712'}
        stroke={isLight ? '#E5EAF0' : 'rgba(255, 255, 255, 0.08)'}
        strokeWidth="1"
      />

      {/* Main Circular C-Shaped Orbital Track (sweeping ~300° from top-right around to bottom-right) */}
      <path
        d="M 33 13.5 A 15 15 0 1 0 35 34.5"
        fill="none"
        stroke="url(#csSyncGrad)"
        strokeWidth="3.2"
        strokeLinecap="round"
        filter={!isLight ? 'url(#csGlow)' : undefined}
      />

      {/* Integrated Synchronization Arrowhead at top terminal (indicating clockwise orbital movement) */}
      <path
        d="M 31 8.5 L 36.5 13.5 L 31 18.5"
        fill="none"
        stroke="url(#csSyncGrad)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Concentric Node / Data Core Point */}
      <circle
        cx="24"
        cy="24"
        r="3.5"
        fill={isLight ? '#101C2C' : '#FFFFFF'}
      />

      {/* Subtle secondary orbital arc representing bidirectional packet handshake */}
      <path
        d="M 19 24 A 5 5 0 0 1 27.5 19.5"
        fill="none"
        stroke={isLight ? '#718096' : 'rgba(255, 255, 255, 0.5)'}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function ClientSyncLogo({
  variant = 'dark', // 'dark' (white text) | 'light' (dark text)
  showWordmark = true,
  size = 'md',
  className = '',
  wordmarkClassName = '',
}) {
  const isLight = variant === 'light';
  const iconSize = size === 'sm' ? 24 : size === 'md' ? 32 : size === 'lg' ? 40 : 48;

  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      <ClientSyncIcon size={iconSize} variant={variant} />

      {showWordmark && (
        <div className={`flex items-baseline tracking-tight ${wordmarkClassName}`}>
          <span
            className={`font-bold text-base sm:text-lg tracking-tight ${
              isLight ? 'text-[#101C2C]' : 'text-white'
            }`}
          >
            Client
          </span>
          <span className="font-semibold text-base sm:text-lg text-teal tracking-tight ml-0.5">
            Sync
          </span>
        </div>
      )}
    </div>
  );
}
