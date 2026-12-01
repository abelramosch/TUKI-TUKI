'use client';

import React from 'react';
import { getCatOption } from '@/lib/constants';
import type { CatAvatarId, CatMood } from '@/lib/types';

interface CatAvatarProps {
  catId: CatAvatarId | string;
  size?: number;
  mood?: CatMood;
  className?: string;
}

export function CatAvatar({ catId, size = 48, mood = 'happy', className = '' }: CatAvatarProps) {
  const pet = getCatOption(catId);
  const ink = '#2B1435';

  // Render adorable cartoon DOGS!
  if (pet.species === 'dog') {
    const isPointyDog =
      pet.id === 'perro_shiba' || pet.id === 'perro_corgi' || pet.id === 'perro_husky';
    const isFluffyPoodle = pet.id === 'perro_fresa';
    const isDalmatian = pet.id === 'perro_dalmata';
    const isPug = pet.id === 'perro_pug';

    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-label={pet.label}
      >
        {/* Background badge */}
        <circle cx="50" cy="50" r="46" fill={pet.bgTint} stroke={ink} strokeWidth="4.5" />

        {/* Ears by dog breed */}
        {isPointyDog ? (
          <>
            {/* Rounded pointy dog ears (Shiba / Corgi / Husky) */}
            <path
              d="M23 47 C16 26, 22 14, 34 22 L43 32 Z"
              fill={pet.furPrimary}
              stroke={ink}
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
            <path d="M25 40 C22 28, 25 22, 32 26 L38 33 Z" fill={pet.earInner} />

            <path
              d="M77 47 C84 26, 78 14, 66 22 L57 32 Z"
              fill={pet.furPrimary}
              stroke={ink}
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
            <path d="M75 40 C78 28, 75 22, 68 26 L62 33 Z" fill={pet.earInner} />
          </>
        ) : isFluffyPoodle ? (
          <>
            {/* Fluffy cloud-like poodle ears */}
            <path
              d="M23 39 C11 40, 9 54, 15 62 C11 70, 21 77, 29 69 Z"
              fill={pet.furSecondary}
              stroke={ink}
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
            <path
              d="M77 39 C89 40, 91 54, 85 62 C89 70, 79 77, 71 69 Z"
              fill={pet.furSecondary}
              stroke={ink}
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
          </>
        ) : (
          <>
            {/* Floppy puppy ears (Dalmatian / Pug) */}
            <path
              d="M24 38 C12 41, 10 61, 18 69 C23 73, 29 67, 29 57 Z"
              fill={pet.furSecondary}
              stroke={ink}
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
            <path
              d="M76 38 C88 41, 90 61, 82 69 C77 73, 71 67, 71 57 Z"
              fill={pet.furSecondary}
              stroke={ink}
              strokeWidth="4.5"
              strokeLinejoin="round"
            />
          </>
        )}

        {/* Poodle fluffy head puff */}
        {isFluffyPoodle && (
          <path
            d="M32 34 C33 21, 45 19, 50 24 C55 19, 67 21, 68 34 Z"
            fill={pet.furPrimary}
            stroke={ink}
            strokeWidth="4.2"
          />
        )}

        {/* Main dog head */}
        <ellipse
          cx="50"
          cy="56"
          rx="31"
          ry="27"
          fill={pet.furPrimary}
          stroke={ink}
          strokeWidth="4.5"
        />

        {/* Breed face markings */}
        {isPointyDog && (
          <>
            {/* Cream cheek & snout mask */}
            <path
              d="M24 58 C24 48, 36 47, 42 52 C46 55, 54 55, 58 52 C64 47, 76 48, 76 58 C76 73, 64 81, 50 81 C36 81, 24 73, 24 58 Z"
              fill={pet.furSecondary}
            />
            {/* Cute eyebrow dots (Shiba/Corgi/Husky signature!) */}
            <ellipse cx="38" cy="43" rx="3.4" ry="2.2" fill={pet.furSecondary} />
            <ellipse cx="62" cy="43" rx="3.4" ry="2.2" fill={pet.furSecondary} />
          </>
        )}

        {isDalmatian && (
          <>
            <circle cx="34" cy="42" r="5.5" fill={ink} opacity="0.88" />
            <circle cx="67" cy="45" r="4.2" fill={ink} opacity="0.88" />
            <circle cx="56" cy="36" r="3.2" fill={ink} opacity="0.88" />
          </>
        )}

        {isPug && (
          <>
            {/* Pug dark soft muzzle */}
            <ellipse cx="50" cy="65" rx="15" ry="11.5" fill={pet.furSecondary} opacity="0.88" />
            <path d="M44 37 Q50 34 56 37" stroke={pet.furSecondary} strokeWidth="3" strokeLinecap="round" />
          </>
        )}

        {/* Rosy cheeks */}
        <ellipse cx="28" cy="63" rx="6" ry="3.8" fill="#FF6B9A" opacity="0.72" />
        <ellipse cx="72" cy="63" rx="6" ry="3.8" fill="#FF6B9A" opacity="0.72" />

        {/* Eyes by mood */}
        {mood === 'love' ? (
          <>
            <path
              d="M32 53 C32 48, 39 48, 39 53 C39 57, 35.5 59, 35.5 59 C35.5 59, 32 57, 32 53 Z"
              fill="#FF477E"
            />
            <path
              d="M61 53 C61 48, 68 48, 68 53 C68 57, 64.5 59, 64.5 59 C64.5 59, 61 57, 61 53 Z"
              fill="#FF477E"
            />
          </>
        ) : mood === 'wink' ? (
          <>
            <circle cx="37" cy="53" r="5" fill={ink} />
            <circle cx="35.3" cy="51.2" r="1.8" fill="#FFFFFF" />
            <path
              d="M57 53 Q63 47 69 53"
              stroke={ink}
              strokeWidth="4"
              strokeLinecap="round"
              fill="none"
            />
          </>
        ) : mood === 'alert' ? (
          <>
            <path d="M31 45 L42 48" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
            <path d="M69 45 L58 48" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
            <circle cx="37" cy="54" r="5" fill={ink} />
            <circle cx="35.5" cy="52.4" r="1.8" fill="#FFFFFF" />
            <circle cx="63" cy="54" r="5" fill={ink} />
            <circle cx="61.5" cy="52.4" r="1.8" fill="#FFFFFF" />
            <path
              d="M78 39 C78 39, 84 47, 81 51 C79.5 53, 76.5 53, 75 51 C72 47, 78 39, 78 39 Z"
              fill="#38B6FF"
              stroke={ink}
              strokeWidth="2.4"
            />
          </>
        ) : mood === 'panic' ? (
          <>
            <circle cx="37" cy="52" r="7.2" fill="#FFFFFF" stroke={ink} strokeWidth="3.2" />
            <circle cx="37" cy="52" r="2.7" fill={ink} />
            <circle cx="63" cy="52" r="7.2" fill="#FFFFFF" stroke={ink} strokeWidth="3.2" />
            <circle cx="63" cy="52" r="2.7" fill={ink} />
            <path
              d="M80 35 C80 35, 86 43, 83 47 C81.5 49, 78.5 49, 77 47 C74 43, 80 35, 80 35 Z"
              fill="#38B6FF"
              stroke={ink}
              strokeWidth="2.2"
            />
          </>
        ) : (
          <>
            <circle cx="37" cy="53" r="5" fill={ink} />
            <circle cx="35.3" cy="51.2" r="1.9" fill="#FFFFFF" />
            <circle cx="63" cy="53" r="5" fill={ink} />
            <circle cx="61.3" cy="51.2" r="1.9" fill="#FFFFFF" />
          </>
        )}

        {/* Dog Nose & Happy Puppy Tongue / Mood Mouth */}
        <ellipse cx="50" cy="61" rx="5.8" ry="4" fill={ink} />
        <ellipse cx="48.5" cy="59.8" rx="1.8" ry="1.1" fill="#FFFFFF" opacity="0.7" />

        {mood === 'panic' ? (
          <ellipse cx="50" cy="72" rx="6" ry="5" fill="#FF5C8A" stroke={ink} strokeWidth="3" />
        ) : mood === 'alert' ? (
          <path
            d="M42 71 Q46 67 50 71 Q54 67 58 71"
            stroke={isPug ? '#FFF3E0' : ink}
            strokeWidth="3.2"
            strokeLinecap="round"
            fill="none"
          />
        ) : (
          <>
            {/* Happy pink puppy tongue */}
            <path
              d="M46 69 L54 69 L54 74 C54 77.5, 46 77.5, 46 74 Z"
              fill="#FF5C8A"
              stroke={ink}
              strokeWidth="2.4"
            />
            <path
              d="M41 67 Q45.5 72 50 66 Q54.5 72 59 67"
              stroke={isPug ? '#FFF3E0' : ink}
              strokeWidth="3.3"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </>
        )}
      </svg>
    );
  }

  // Render adorable cartoon CATS!
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label={pet.label}
    >
      {/* Background circle badge */}
      <circle cx="50" cy="50" r="46" fill={pet.bgTint} stroke={ink} strokeWidth="4.5" />

      {/* Left ear */}
      <path
        d="M23 44 L19 17 L41 29 Z"
        fill={pet.furPrimary}
        stroke={ink}
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path d="M25 38 L24 24 L36 31 Z" fill={pet.earInner} />

      {/* Right ear */}
      <path
        d="M77 44 L81 17 L59 29 Z"
        fill={pet.id === 'calico' ? '#2B1435' : pet.furPrimary}
        stroke={ink}
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <path d="M75 38 L76 24 L64 31 Z" fill={pet.earInner} />

      {/* Head shape */}
      <ellipse
        cx="50"
        cy="56"
        rx="32"
        ry="27"
        fill={pet.furPrimary}
        stroke={ink}
        strokeWidth="4.5"
      />

      {/* Markings by cat variety */}
      {pet.id === 'calico' ? (
        <>
          <path
            d="M24 41 C31 32, 42 30, 44 38 C45 44, 34 50, 24 46 Z"
            fill={pet.furSecondary}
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
          <path d="M50 31 V40" stroke={pet.furSecondary} strokeWidth="4.5" strokeLinecap="round" />
          <path d="M41 33 L43 40" stroke={pet.furSecondary} strokeWidth="4" strokeLinecap="round" />
          <path d="M59 33 L57 40" stroke={pet.furSecondary} strokeWidth="4" strokeLinecap="round" />
        </>
      )}

      {/* Rosy cheeks */}
      <ellipse cx="29" cy="63" rx="6.5" ry="4" fill="#FF6B9A" opacity="0.72" />
      <ellipse cx="71" cy="63" rx="6.5" ry="4" fill="#FF6B9A" opacity="0.72" />

      {/* Eyes by mood */}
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
      ) : mood === 'alert' ? (
        <>
          <path d="M31 46 L42 49" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M69 46 L58 49" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="37" cy="55" r="5" fill={ink} />
          <circle cx="35.5" cy="53.4" r="1.8" fill="#FFFFFF" />
          <circle cx="63" cy="55" r="5" fill={ink} />
          <circle cx="61.5" cy="53.4" r="1.8" fill="#FFFFFF" />
          <path
            d="M78 39 C78 39, 84 47, 81 51 C79.5 53, 76.5 53, 75 51 C72 47, 78 39, 78 39 Z"
            fill="#38B6FF"
            stroke={ink}
            strokeWidth="2.4"
          />
        </>
      ) : mood === 'panic' ? (
        <>
          <circle cx="37" cy="53" r="7.5" fill="#FFFFFF" stroke={ink} strokeWidth="3.2" />
          <circle cx="37" cy="53" r="2.8" fill={ink} />
          <circle cx="63" cy="53" r="7.5" fill="#FFFFFF" stroke={ink} strokeWidth="3.2" />
          <circle cx="63" cy="53" r="2.8" fill={ink} />
          <path
            d="M80 35 C80 35, 86 43, 83 47 C81.5 49, 78.5 49, 77 47 C74 43, 80 35, 80 35 Z"
            fill="#38B6FF"
            stroke={ink}
            strokeWidth="2.2"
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

      {/* Nose & Mouth */}
      <path d="M47 60 L53 60 L50 64 Z" fill="#FF5C8A" stroke={ink} strokeWidth="2.2" strokeLinejoin="round" />
      {mood === 'panic' ? (
        <ellipse cx="50" cy="71" rx="6.5" ry="5.5" fill="#FF5C8A" stroke={ink} strokeWidth="3.2" />
      ) : mood === 'alert' ? (
        <path
          d="M42 70 Q46 66 50 70 Q54 66 58 70"
          stroke={ink}
          strokeWidth="3.4"
          strokeLinecap="round"
          fill="none"
        />
      ) : (
        <path
          d="M42 66 Q46 71 50 65 Q54 71 58 66"
          stroke={ink}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      )}

      {/* Whiskers */}
      <path d="M14 56 L24 58" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M14 64 L24 63" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M86 56 L76 58" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M86 64 L76 63" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
    </svg>
  );
}
