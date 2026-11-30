'use client';

import React, { useState } from 'react';
import { X, Save, LogOut, RotateCcw, Sparkles } from 'lucide-react';
import { CAT_AVATARS, CURRENCIES } from '@/lib/constants';
import type { CatAvatarId, CoupleMember, CoupleSpace, CurrencyCode } from '@/lib/types';
import { CatAvatar } from './CatAvatar';

interface SettingsModalProps {
  couple: CoupleSpace;
  currentMember: CoupleMember;
  isDemoMode: boolean;
  onClose: () => void;
  onSave: (updates: {
    coupleName: string;
    currencyCode: CurrencyCode;
    displayName: string;
    catAvatar: CatAvatarId;
  }) => Promise<void> | void;
  onSignOut: () => void;
}

export function SettingsModal({
  couple,
  currentMember,
  isDemoMode,
  onClose,
  onSave,
  onSignOut,
}: SettingsModalProps) {
  const [coupleName, setCoupleName] = useState(couple.name);
  const [currencyCode, setCurrencyCode] = useState<CurrencyCode>(couple.currency_code);
  const [displayName, setDisplayName] = useState(currentMember.display_name);
  const [catAvatar, setCatAvatar] = useState<CatAvatarId>(currentMember.cat_avatar);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!coupleName.trim() || !displayName.trim()) {
      setError('Por favor completa el nombre del espacio y tu apodo.');
      return;
    }
    setSaving(true);
    try {
      await onSave({
        coupleName: coupleName.trim(),
        currencyCode,
        displayName: displayName.trim(),
        catAvatar,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form className="modal-box" onSubmit={handleSubmit}>
        <div className="modal-header">
          <h2 id="settings-modal-title" className="modal-title">
            <Sparkles size={21} color="#FF5C8A" />
            Ajustes del Nidito
          </h2>
          <button
            type="button"
            className="btn btn-white btn-icon"
            onClick={onClose}
            aria-label="Cerrar"
          >
            <X size={20} />
          </button>
        </div>

        <div className="field">
          <label htmlFor="settings-couple-name" className="field-label">
            Nombre del espacio de pareja
          </label>
          <input
            id="settings-couple-name"
            type="text"
            className="input"
            value={coupleName}
            onChange={(e) => setCoupleName(e.target.value)}
            maxLength={40}
            required
          />
        </div>

        <div className="field">
          <label htmlFor="settings-currency" className="field-label">
            Moneda compartida
          </label>
          <select
            id="settings-currency"
            className="select"
            value={currencyCode}
            onChange={(e) => setCurrencyCode(e.target.value as CurrencyCode)}
          >
            {CURRENCIES.map((cur) => (
              <option key={cur.code} value={cur.code}>
                {cur.flag} {cur.name} — {cur.symbol}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="settings-display-name" className="field-label">
            Tu nombre / apodo
          </label>
          <input
            id="settings-display-name"
            type="text"
            className="input"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={30}
            required
          />
        </div>

        <div className="field">
          <span className="field-label">Tu gatito</span>
          <div className="cat-picker-grid">
            {CAT_AVATARS.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`cat-pick-btn ${catAvatar === cat.id ? 'selected' : ''}`}
                onClick={() => setCatAvatar(cat.id)}
              >
                <CatAvatar catId={cat.id} size={42} mood={catAvatar === cat.id ? 'love' : 'happy'} />
                <span className="cat-pick-name">{cat.label.split(' ')[0]}</span>
              </button>
            ))}
          </div>
        </div>

        {error && <div className="notice-box notice-error">{error}</div>}

        <button type="submit" className="btn btn-pink btn-block" disabled={saving}>
          <Save size={18} />
          {saving ? 'Guardando...' : 'Guardar ajustes'}
        </button>

        <button
          type="button"
          className="btn btn-white btn-block"
          onClick={() => {
            onClose();
            onSignOut();
          }}
        >
          {isDemoMode ? <RotateCcw size={17} /> : <LogOut size={17} />}
          {isDemoMode ? 'Volver a pantalla inicial / Crear otro nidito' : 'Cerrar sesión'}
        </button>
      </form>
    </div>
  );
}
