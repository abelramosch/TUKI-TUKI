'use client';

import React, { useState } from 'react';
import { CAT_AVATARS, getCatOption } from '@/lib/constants';
import type { CatAvatarId, CatMood, PetSpecies } from '@/lib/types';
import { CatAvatar } from './CatAvatar';

interface PetAvatarPickerProps {
  value: CatAvatarId;
  onChange: (id: CatAvatarId) => void;
  selectedMood?: CatMood;
  size?: number;
}

export function PetAvatarPicker({
  value,
  onChange,
  selectedMood = 'love',
  size = 42,
}: PetAvatarPickerProps) {
  const initialSpecies: PetSpecies = getCatOption(value).species;
  const [speciesTab, setSpeciesTab] = useState<PetSpecies>(initialSpecies);

  const visiblePets = CAT_AVATARS.filter((p) => p.species === speciesTab);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <div className="pet-species-tabs">
        <button
          type="button"
          className={`pet-species-btn ${speciesTab === 'cat' ? 'active' : ''}`}
          onClick={() => setSpeciesTab('cat')}
        >
          🐱 Gatos (6)
        </button>
        <button
          type="button"
          className={`pet-species-btn ${speciesTab === 'dog' ? 'active' : ''}`}
          onClick={() => setSpeciesTab('dog')}
        >
          🐶 Perros (6)
        </button>
      </div>

      <div className="cat-picker-grid">
        {visiblePets.map((pet) => {
          const isSelected = value === pet.id;
          return (
            <button
              key={pet.id}
              type="button"
              className={`cat-pick-btn ${isSelected ? 'selected' : ''}`}
              onClick={() => onChange(pet.id)}
            >
              <CatAvatar
                catId={pet.id}
                size={size}
                mood={isSelected ? selectedMood : 'happy'}
              />
              <span className="cat-pick-name">{pet.shortName}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
