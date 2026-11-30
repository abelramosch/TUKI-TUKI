'use client';

import React from 'react';
import { getCatOption } from '@/lib/constants';
import type { CatAvatarId } from '@/lib/types';

interface CatAvatarProps {
  catId: CatAvatarId | string;
  size?: number;
  mood?: 'happy' | 'wink' | 'love';
  className?: string;
}

export function CatAvatar({ catId, size = 48, mood = 'happy', className = '' }: CatAvatarProps) {
  const cat = getCatOption(catId);
  const ink = '#2B1435';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label={cat.label}
    >
      {/* Background circle badge */}
      <circle cx="50" cy="50" r="46" fill={cat.bgTint} stroke={ink} strokeWidth="4.5" />

      {/* Left ear */}
      <path
        d="M23 44 L19 17 L41 29 Z"
        fill={cat.furPrimary}
        stroke={ink}
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path d="M25 38 L24 24 L36 31 Z" fill={cat.earInner} />

      {/* Right ear */}
      <path
        d="M77 44 L81 17 L59 29 Z"
        fill={cat.id === 'calico' ? '#2B1435' : cat.furPrimary}
        stroke={ink}
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path d="M75 38 L76 24 L64 31 Z" fill={cat.earInner} />

      {/* Head shape */}
      <ellipse
        cx="50"
        cy="56"
        rx="32"
        ry="27"
        fill={cat.furPrimary}
        stroke={ink}
        strokeWidth="4.5"
      />

      {/* Markings by cat variety */}
      {cat.id === 'calico' ? (
        <>
          <path
            d="M24 41 C31 32, 42 30, 44 38 C45 44, 34 50, 24 46 Z"
            fill={cat.furSecondary}
          />
          <path
            d="M62 34 C72 34, 78 42, 78 50 C70 50, 62 44, 62 34 Z"
            fill="#2B1435"
            opacity="0.88"
          />
        </>
      ) : (
        <>
          {/* Cute forehead tabby stripes */}
          <path d="M50 31 V40" stroke={cat.furSecondary} strokeWidth="4.5" strokeLinecap="round" />
          <path d="M41 33 L43 40" stroke={cat.furSecondary} strokeWidth="4" strokeLinecap="round" />
          <path d="M59 33 L57 40" stroke={cat.furSecondary} strokeWidth="4" strokeLinecap="round" />
        </>
      )}

      {/* Rosy cheeks */}
      <ellipse cx="29" cy="63" rx="6.5" ry="4" fill="#FF6B9A" opacity="0.72" />
      <ellipse cx="71" cy="63" rx="6.5" ry="4" fill="#FF6B9A" opacity="0.72" />

      {/* Eyes */}
      {mood === 'love' ? (
        <>
          <path
            d="M32 54 C32 49, 39 49, 39 54 C39 58, 35.5 60, 35.5 60 C35.5 60, 32 58, 32 54 Z"
            fill="#FF477E"
          />
          <path
            d="M61 54 C61 49, 68 49, 68 54 C68 58, 64.5 60, 64.5 60 C64.5 60, 61 58, 61 54 Z"
            fill="#FF477E"
          />
        </>
      ) : mood === 'wink' ? (
        <>
          <circle cx="37" cy="54" r="5" fill={ink} />
          <circle cx="35.3" cy="52.2" r="1.8" fill="#FFFFFF" />
          <path
            d="M57 54 Q63 48 69 54"
            stroke={ink}
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
        </>
      ) : (
        <>
          <circle cx="37" cy="54" r="5" fill={ink} />
          <circle cx="35.3" cy="52.2" r="1.9" fill="#FFFFFF" />
          <circle cx="63" cy="54" r="5" fill={ink} />
          <circle cx="61.3" cy="52.2" r="1.9" fill="#FFFFFF" />
        </>
      )}

      {/* Cute heart nose & smile */}
      <path d="M47 60 L53 60 L50 64 Z" fill="#FF5C8A" stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
      <path
        d="M42 66 Q46 71 50 65 Q54 71 58 66"
        stroke={ink}
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />

      {/* Whiskers */}
      <path d="M14 56 L24 58" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M14 64 L24 63" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M86 56 L76 58" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M86 64 L76 63" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}
