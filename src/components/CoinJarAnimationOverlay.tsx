'use client';

import React, { useEffect } from 'react';
import { formatMoney } from '@/lib/constants';
import type { CurrencyCode } from '@/lib/types';

export interface CoinJarCelebration {
  amount: number;
  goalTitle: string;
  goalEmoji: string;
  currencyCode: CurrencyCode;
}

interface CoinJarAnimationOverlayProps {
  celebration: CoinJarCelebration;
  onDone: () => void;
}

const FALLING_COINS = [
  { id: 1, left: '46%', delay: '0s', duration: '1.05s', scale: 1 },
  { id: 2, left: '53%', delay: '0.18s', duration: '1.0s', scale: 0.92 },
  { id: 3, left: '43%', delay: '0.36s', duration: '1.08s', scale: 0.96 },
  { id: 4, left: '50%', delay: '0.54s', duration: '1.02s', scale: 1.04 },
  { id: 5, left: '47%', delay: '0.72s', duration: '1.0s', scale: 0.94 },
  { id: 6, left: '54%', delay: '0.9s', duration: '1.06s', scale: 0.98 },
];

/**
 * Single golden coin SVG with an engraved cat paw print right in the center!
 */
function PawCoinSvg({ size = 44 }: { size?: number }) {
  const ink = '#2B1435';
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {/* Coin outer rim */}
      <circle cx="32" cy="32" r="29" fill="#FFD43B" stroke={ink} strokeWidth="4" />
      {/* Inner engraved ring */}
      <circle cx="32" cy="32" r="22" fill="#FFC024" stroke="#D98200" strokeWidth="2.5" />
      {/* Shine highlight */}
      <path d="M16 20 Q21 12 31 11" stroke="#FFF4B8" strokeWidth="3.5" strokeLinecap="round" />

      {/* Engraved Cat Paw Print (1 main pad + 4 toe beans) */}
      <ellipse cx="32" cy="38.5" rx="8.8" ry="6.8" fill="#C97300" />
      <ellipse cx="32" cy="37.5" rx="7.6" ry="5.6" fill="#E68A00" />
      <circle cx="21.5" cy="29.5" r="3.4" fill="#C97300" />
      <circle cx="28.2" cy="24.2" r="3.6" fill="#C97300" />
      <circle cx="36.2" cy="24.2" r="3.6" fill="#C97300" />
      <circle cx="42.5" cy="29.5" r="3.4" fill="#C97300" />
    </svg>
  );
}

export function CoinJarAnimationOverlay({
  celebration,
  onDone,
}: CoinJarAnimationOverlayProps) {
  useEffect(() => {
    const timer = window.setTimeout(onDone, 2900);
    return () => window.clearTimeout(timer);
  }, [onDone]);

  return (
    <div
      className="coin-jar-overlay"
      role="status"
      aria-live="polite"
      onClick={onDone}
      title="Toca para cerrar"
    >
      <div className="coin-jar-card" onClick={(e) => e.stopPropagation()}>
        <div className="coin-jar-stage">
          {/* Falling paw-stamped golden coins */}
          {FALLING_COINS.map((coin) => (
            <div
              key={coin.id}
              className="falling-paw-coin"
              style={{
                left: coin.left,
                animationDelay: coin.delay,
                animationDuration: coin.duration,
                transform: `translateX(-50%) scale(${coin.scale})`,
              }}
            >
              <PawCoinSvg size={42} />
            </div>
          ))}

          {/* Floating celebration hearts & sparkles */}
          <span className="jar-sparkle jar-sparkle-1" aria-hidden="true">
            ✨
          </span>
          <span className="jar-sparkle jar-sparkle-2" aria-hidden="true">
            💖
          </span>
          <span className="jar-sparkle jar-sparkle-3" aria-hidden="true">
            🐾
          </span>
          <span className="jar-sparkle jar-sparkle-4" aria-hidden="true">
            ⭐
          </span>

          {/* Big Cartoon Glass Savings Jar (Tarro de Ahorros) */}
          <svg
            viewBox="0 0 220 210"
            className="savings-jar-svg"
            aria-label="Tarro de ahorros recibiendo monedas con huellas de gato"
          >
            {/* Open glass mouth & rim */}
            <rect
              x="58"
              y="18"
              width="104"
              height="18"
              rx="9"
              fill="#FFF8EB"
              stroke="#2B1435"
              strokeWidth="5"
            />
            <rect
              x="66"
              y="34"
              width="88"
              height="14"
              rx="4"
              fill="#DAF1FF"
              stroke="#2B1435"
              strokeWidth="4.5"
            />

            {/* Jar body glass container */}
            <path
              d="M52 54 C36 62, 32 82, 32 108 L32 164 C32 186, 48 198, 70 198 L150 198 C172 198, 188 186, 188 164 L188 108 C188 82, 184 62, 168 54 Z"
              fill="#EBF9FF"
              stroke="#2B1435"
              strokeWidth="5.5"
              strokeLinejoin="round"
            />

            {/* Rising golden coin pile inside the jar */}
            <clipPath id="jar-interior-clip">
              <path d="M55 58 C41 66, 37 84, 37 108 L37 163 C37 182, 50 193, 70 193 L150 193 C170 193, 183 182, 183 163 L183 108 C183 84, 179 66, 165 58 Z" />
            </clipPath>

            <g clipPath="url(#jar-interior-clip)">
              <g className="jar-coin-fill">
                <rect x="30" y="102" width="160" height="98" fill="#FFD43B" />
                {/* Stacked mini paw-coins peeking along top of pile */}
                <circle cx="56" cy="108" r="14" fill="#FFC024" stroke="#2B1435" strokeWidth="3.5" />
                <circle cx="84" cy="103" r="15" fill="#FFD43B" stroke="#2B1435" strokeWidth="3.5" />
                <circle cx="114" cy="107" r="15" fill="#FFC024" stroke="#2B1435" strokeWidth="3.5" />
                <circle cx="144" cy="103" r="15" fill="#FFD43B" stroke="#2B1435" strokeWidth="3.5" />
                <circle cx="168" cy="110" r="14" fill="#FFC024" stroke="#2B1435" strokeWidth="3.5" />

                {/* Little paw prints visible on settled coins */}
                <circle cx="84" cy="105" r="3.8" fill="#C97300" />
                <circle cx="80" cy="99" r="1.7" fill="#C97300" />
                <circle cx="84" cy="97.5" r="1.7" fill="#C97300" />
                <circle cx="88" cy="99" r="1.7" fill="#C97300" />

                <circle cx="144" cy="105" r="3.8" fill="#C97300" />
                <circle cx="140" cy="99" r="1.7" fill="#C97300" />
                <circle cx="144" cy="97.5" r="1.7" fill="#C97300" />
                <circle cx="148" cy="99" r="1.7" fill="#C97300" />
              </g>
            </g>

            {/* Cute pink ribbon around jar neck */}
            <path
              d="M62 47 L158 47 L154 58 L66 58 Z"
              fill="#FF5C8A"
              stroke="#2B1435"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            <circle cx="110" cy="52" r="7" fill="#FFC93C" stroke="#2B1435" strokeWidth="3.5" />

            {/* Front label on the jar */}
            <rect
              x="56"
              y="122"
              width="108"
              height="46"
              rx="14"
              fill="#FFFFFF"
              stroke="#2B1435"
              strokeWidth="4"
            />
            <text
              x="110"
              y="143"
              textAnchor="middle"
              fill="#2B1435"
              fontSize="13"
              fontWeight="800"
              fontFamily="var(--font-display), sans-serif"
            >
              🐾 AHORROS
            </text>
            <text
              x="110"
              y="160"
              textAnchor="middle"
              fill="#E2386C"
              fontSize="12"
              fontWeight="800"
              fontFamily="var(--font-body), sans-serif"
            >
              ¡Guardado!
            </text>

            {/* Glass reflection streaks */}
            <path
              d="M48 76 C45 96, 45 128, 48 154"
              stroke="#FFFFFF"
              strokeWidth="6"
              strokeLinecap="round"
              opacity="0.82"
            />
            <circle cx="50" cy="168" r="3.5" fill="#FFFFFF" opacity="0.85" />
          </svg>
        </div>

        <div className="coin-jar-caption">
          <div className="coin-jar-amount">
            +{formatMoney(celebration.amount, celebration.currencyCode)}
          </div>
          <div className="coin-jar-goal">
            {celebration.goalEmoji} Ahorrado en <strong>{celebration.goalTitle}</strong>
          </div>
          <button type="button" className="btn btn-yellow btn-sm" onClick={onDone}>
            ✨ ¡Genial!
          </button>
        </div>
      </div>
    </div>
  );
}
