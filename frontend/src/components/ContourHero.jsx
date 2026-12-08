import React from 'react';

/**
 * AURA RAG Neural Retrieval Core & X-Ray Prism centerpiece.
 * Visualizes vector embeddings, orbiting knowledge chunks, and the live X-Ray scan beam.
 */
export default function ContourHero({ compact = false }) {
  const sizeClass = compact ? 'w-56 h-56' : 'w-64 h-64 sm:w-72 sm:h-72 md:w-80 md:h-80';

  return (
    <div
      className={`relative flex items-center justify-center select-none pointer-events-none ${
        compact ? 'opacity-20 scale-95' : 'opacity-95'
      }`}
    >
      {/* Ambient gold & teal radial aura */}
      <div
        className="absolute rounded-full blur-3xl animate-aura-pulse"
        style={{
          width: compact ? '220px' : '320px',
          height: compact ? '220px' : '320px',
          background:
            'radial-gradient(circle at 45% 45%, rgba(245, 184, 46, 0.18), rgba(0, 214, 160, 0.12) 48%, transparent 74%)',
        }}
      />

      {/* Multi-layered SVG RAG Core */}
      <div className={`relative ${sizeClass} flex items-center justify-center`}>
        <svg
          viewBox="0 0 320 320"
          className="w-full h-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="auraCoreGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFD166" />
              <stop offset="55%" stopColor="#F5B82E" />
              <stop offset="100%" stopColor="#00D6A0" />
            </linearGradient>
            <linearGradient id="auraScanBeam" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#00D6A0" stopOpacity="0" />
              <stop offset="50%" stopColor="#00D6A0" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#00D6A0" stopOpacity="0" />
            </linearGradient>
            <radialGradient id="auraCoreGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#F5B82E" stopOpacity="0.28" />
              <stop offset="55%" stopColor="#00D6A0" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#09090D" stopOpacity="0" />
            </radialGradient>
            <clipPath id="auraCoreClip">
              <circle cx="160" cy="160" r="64" />
            </clipPath>
          </defs>

          {/* Deep subtle core glow */}
          <circle cx="160" cy="160" r="96" fill="url(#auraCoreGlow)" />

          {/* Outer Vector Space Orbit (clockwise) */}
          <g className="animate-aura-orbit" style={{ transformOrigin: '160px 160px' }}>
            <circle
              cx="160"
              cy="160"
              r="134"
              fill="none"
              stroke="#2B2B36"
              strokeWidth="1"
              strokeDasharray="4 8"
            />
            <circle
              cx="160"
              cy="160"
              r="134"
              fill="none"
              stroke="#F5B82E"
              strokeOpacity="0.45"
              strokeWidth="1.5"
              strokeDasharray="42 180 18 180"
              strokeLinecap="round"
            />

            {/* Orbiting knowledge chunk nodes on outer ring */}
            <g>
              <line x1="160" y1="160" x2="160" y2="26" stroke="#F5B82E" strokeOpacity="0.14" strokeWidth="1" />
              <circle cx="160" cy="26" r="4.5" fill="#14141B" stroke="#F5B82E" strokeWidth="1.75" />
              <circle cx="160" cy="26" r="1.8" fill="#FFD166" />
            </g>
            <g>
              <line x1="160" y1="160" x2="276" y2="227" stroke="#00D6A0" strokeOpacity="0.14" strokeWidth="1" />
              <circle cx="276" cy="227" r="4.5" fill="#14141B" stroke="#00D6A0" strokeWidth="1.75" />
              <circle cx="276" cy="227" r="1.8" fill="#00D6A0" />
            </g>
            <g>
              <line x1="160" y1="160" x2="44" y2="227" stroke="#F5B82E" strokeOpacity="0.12" strokeWidth="1" />
              <circle cx="44" cy="227" r="3.8" fill="#14141B" stroke="#F5B82E" strokeOpacity="0.7" strokeWidth="1.5" />
            </g>
          </g>

          {/* Inner Retrieval Ring (counter-clockwise) */}
          <g className="animate-aura-orbit-reverse" style={{ transformOrigin: '160px 160px' }}>
            <circle
              cx="160"
              cy="160"
              r="98"
              fill="none"
              stroke="#00D6A0"
              strokeOpacity="0.32"
              strokeWidth="1.25"
              strokeDasharray="24 22 6 22"
              strokeLinecap="round"
            />
            <circle
              cx="160"
              cy="160"
              r="82"
              fill="none"
              stroke="#2B2B36"
              strokeWidth="1"
            />
            {/* Retrieved chunk satellites */}
            <circle cx="160" cy="62" r="3.5" fill="#00D6A0" />
            <circle cx="245" cy="209" r="3" fill="#F5B82E" />
            <circle cx="75" cy="209" r="2.8" fill="#92929F" />
          </g>

          {/* Central Glassmorphic Core */}
          <circle
            cx="160"
            cy="160"
            r="64"
            fill="#14141B"
            fillOpacity="0.88"
            stroke="url(#auraCoreGold)"
            strokeOpacity="0.55"
            strokeWidth="1.5"
          />

          {/* X-Ray Laser Scanline sweeping across the Core */}
          <g clipPath="url(#auraCoreClip)">
            <g className="animate-aura-scan">
              <rect x="92" y="158" width="136" height="3" fill="url(#auraScanBeam)" />
              <rect x="96" y="148" width="128" height="12" fill="#00D6A0" fillOpacity="0.08" />
            </g>
          </g>

          {/* Central AURA Prism Emblem */}
          <g className="animate-aura-pulse" style={{ transformOrigin: '160px 160px' }}>
            {/* Outer prism */}
            <path
              d="M160 116 L198 184 L122 184 Z"
              fill="none"
              stroke="url(#auraCoreGold)"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            {/* Inner X-Ray facet */}
            <path
              d="M160 132 L182 174 L138 174 Z"
              fill="#F5B82E"
              fillOpacity="0.14"
              stroke="#00D6A0"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Neural apex node */}
            <circle cx="160" cy="158" r="4" fill="#FFD166" />
            <circle cx="160" cy="158" r="8" fill="#F5B82E" fillOpacity="0.22" />
          </g>
        </svg>
      </div>
    </div>
  );
}
