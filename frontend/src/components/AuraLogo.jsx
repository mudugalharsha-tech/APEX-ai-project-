import React from 'react';

/**
 * Geometric gold prism emblem matching the AURA RAG brand identity.
 */
export default function AuraLogo({ className = 'w-6 h-6' }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M16 3L28 26H4L16 3Z"
        stroke="#F5B82E"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M16 10L22.5 22.5H9.5L16 10Z"
        fill="#F5B82E"
        fillOpacity="0.22"
        stroke="#FFD166"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="18.5" r="2" fill="#00D6A0" />
    </svg>
  );
}
