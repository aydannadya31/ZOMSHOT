import React from 'react';
import type { UpgradeKey } from '../game/types';

export function ZomshotEmblem({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 420 118"
      className={className}
      role="img"
      aria-label="ZOMSHOT"
    >
      <defs>
        <linearGradient id="zomshotMetal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f5e7c8" />
          <stop offset="52%" stopColor="#d9b678" />
          <stop offset="100%" stopColor="#946a38" />
        </linearGradient>
        <linearGradient id="zomshotRust" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#d95932" />
          <stop offset="100%" stopColor="#8c2519" />
        </linearGradient>
      </defs>

      {/* Weathered military steel plate backing */}
      <path
        d="M14 22 L38 8 L384 8 L406 22 L400 96 L380 108 L40 108 L20 96 Z"
        fill="#171a1c"
        stroke="#4f4639"
        strokeWidth="3"
      />
      <path
        d="M22 25 L41 14 L380 14 L398 25 L393 92 L376 102 L44 102 L27 92 Z"
        fill="none"
        stroke="#2c312c"
        strokeWidth="1.5"
      />

      {/* Corner rivets */}
      <circle cx="36" cy="24" r="3" fill="#5e5445" />
      <circle cx="384" cy="24" r="3" fill="#5e5445" />
      <circle cx="36" cy="92" r="3" fill="#5e5445" />
      <circle cx="384" cy="92" r="3" fill="#5e5445" />

      {/* Target crosshair behind O */}
      <circle cx="151" cy="60" r="31" fill="none" stroke="url(#zomshotRust)" strokeWidth="2.5" opacity="0.7" />
      <line x1="151" y1="22" x2="151" y2="35" stroke="#d95932" strokeWidth="2.5" />
      <line x1="151" y1="85" x2="151" y2="98" stroke="#d95932" strokeWidth="2.5" />

      {/* Bold stencil display title */}
      <text
        x="210"
        y="79"
        textAnchor="middle"
        fill="url(#zomshotMetal)"
        stroke="#0b0d0e"
        strokeWidth="6"
        paintOrder="stroke fill"
        style={{
          fontFamily: '"Barlow Condensed", sans-serif',
          fontWeight: 800,
          fontSize: '72px',
          letterSpacing: '0.09em',
        }}
      >
        ZOMSHOT
      </text>

      {/* Rust hazard bar beneath */}
      <rect x="64" y="92" width="292" height="4" fill="url(#zomshotRust)" />
    </svg>
  );
}

export function CoinIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#17130a" />
      <circle cx="12" cy="12" r="8.5" fill="#e5a92e" />
      <circle cx="12" cy="12" r="6" fill="none" stroke="#9e6d16" strokeWidth="1.5" />
      <path d="M12 7.5v9M9.5 10.5c0-1.1 1.1-1.8 2.5-1.8s2.5.7 2.5 1.7c0 2-5 1.4-5 3.6 0 1 1.1 1.8 2.5 1.8s2.5-.7 2.5-1.8" stroke="#fff0b5" strokeWidth="1.7" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function UpgradeIcon({ type, className = 'w-6 h-6' }: { type: UpgradeKey; className?: string }) {
  switch (type) {
    case 'weapon':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M2 12h15l3-2h2v4h-3l-2 1h-4l-1.5 4H8.5L10 15H6l-2 2H2v-5z" fill="#131517" stroke="#0d0f11" strokeWidth="1.5" />
          <path d="M3 12.5h13.5l2.5-1.5h2v2.5h-2.5L16.5 15H12l-1.2 3.5H9.2L10.3 15H6l-1.5 1.5H3v-4z" fill="#e87f35" />
          <rect x="7" y="10.5" width="7" height="2" fill="#f7c873" />
        </svg>
      );
    case 'health':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="4" fill="#171212" />
          <path d="M9.5 5h5v4.5H19v5h-4.5V19h-5v-4.5H5v-5h4.5V5z" fill="#d94848" />
          <rect x="10.5" y="6" width="3" height="4" fill="#ff9e9e" opacity="0.55" />
        </svg>
      );
    case 'speed':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M13 2L4 14h6l-1 8 11-12h-6l-1-8z" fill="#101814" stroke="#0d0f11" strokeWidth="2" strokeLinejoin="round" />
          <path d="M13 3.5L5.5 13.5H11l-.8 6.5 8.8-10h-5.5l-.5-6.5z" fill="#3fb37f" />
          <path d="M12.5 5.5L8 12h3.5l1-6.5z" fill="#9ef2c8" opacity="0.6" />
        </svg>
      );
    case 'shield':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 2L4 5.5v6.2c0 5 3.4 9.2 8 10.8 4.6-1.6 8-5.8 8-10.8V5.5L12 2z" fill="#10161d" />
          <path d="M12 3.5L5.5 6.4v5.2c0 4.2 2.8 7.8 6.5 9.2 3.7-1.4 6.5-5 6.5-9.2V6.4L12 3.5z" fill="#4c94d8" />
          <path d="M12 4.8L6.8 7.1v4.4c0 3.3 2 6.2 5.2 7.5V4.8z" fill="#8bc5fa" opacity="0.45" />
        </svg>
      );
  }
}

export function ChestIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="2" y="5" width="20" height="15" rx="2" fill="#161410" />
      <rect x="3.5" y="6.5" width="17" height="12" rx="1" fill="#6b5c3e" />
      <rect x="3.5" y="6.5" width="17" height="5" fill="#877550" />
      <rect x="3.5" y="11" width="17" height="2" fill="#232527" />
      <rect x="10" y="9.5" width="4" height="5" fill="#f5cb5c" />
    </svg>
  );
}

export function SoundIcon({ muted, className = 'w-5 h-5' }: { muted: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="currentColor" />
      {muted ? (
        <>
          <line x1="22" y1="9" x2="16" y2="15" />
          <line x1="16" y1="9" x2="22" y2="15" />
        </>
      ) : (
        <>
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
          <path d="M19 5a9.5 9.5 0 0 1 0 14" />
        </>
      )}
    </svg>
  );
}

export function PauseIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <rect x="6" y="4" width="4.5" height="16" rx="1" />
      <rect x="13.5" y="4" width="4.5" height="16" rx="1" />
    </svg>
  );
}

export function FireButtonIcon({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <circle cx="12" cy="12" r="7" />
      <circle cx="12" cy="12" r="2.2" fill="currentColor" />
      <line x1="12" y1="2" x2="12" y2="6" />
      <line x1="12" y1="18" x2="12" y2="22" />
      <line x1="2" y1="12" x2="6" y2="12" />
      <line x1="18" y1="12" x2="22" y2="12" />
    </svg>
  );
}
