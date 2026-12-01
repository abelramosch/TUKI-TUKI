'use client';

import React, { useRef, useState } from 'react';
import { X, Palette, ImagePlus, Trash2, Check } from 'lucide-react';
import { BACKGROUND_THEMES } from '@/lib/constants';
import { compressGalleryImage } from '@/lib/backgroundStore';
import type { BackgroundPreference } from '@/lib/types';

interface AppearanceModalProps {
  preference: BackgroundPreference;
  onChange: (next: BackgroundPreference) => void;
  onClose: () => void;
}

export function AppearanceModal({
  preference,
  onChange,
  onClose,
}: AppearanceModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const compressedDataUrl = await compressGalleryImage(file, 1440);
      onChange({
        presetId: 'custom',
        customImageDataUrl: compressedDataUrl,
        overlayOpacity: preference.overlayOpacity ?? 0.22,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar esa imagen.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="appearance-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-box">
        <div className="modal-header">
          <h2 id="appearance-modal-title" className="modal-title">
            <Palette size={22} color="#FF5C8A" />
            Fondos de la app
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

        <p className="panel-subtitle" style={{ marginTop: '-6px' }}>
          Elige un fondo caricaturesco o sube una foto especial de ustedes desde tu galería.
        </p>

        {/* Preset Themes Grid */}
        <div className="field">
          <span className="field-label">Fondos prediseñados</span>
          <div className="bg-presets-grid">
            {BACKGROUND_THEMES.map((theme) => {
              const selected = preference.presetId === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  className={`bg-preset-card ${selected ? 'selected' : ''}`}
                  onClick={() =>
                    onChange({
                      ...preference,
                      presetId: theme.id,
                    })
                  }
                >
                  <div
                    className="bg-preset-swatch"
                    style={{ background: theme.previewSwatch }}
                  >
                    <span style={{ fontSize: '1.35rem' }}>{theme.emoji}</span>
                    {selected && (
                      <span className="bg-check-badge">
                        <Check size={12} />
                      </span>
                    )}
                  </div>
                  <span className="bg-preset-label">{theme.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Upload Custom Background from Phone / PC Gallery */}
        <div className="custom-bg-box">
          <span className="field-label">📷 Tu propia foto de galería</span>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleFileSelected}
          />

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-pink btn-sm"
              style={{ flex: 1 }}
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              <ImagePlus size={16} />
              {uploading
                ? 'Cargando foto...'
                : preference.customImageDataUrl
                  ? 'Cambiar foto de galería'
                  : 'Elegir foto de mi galería'}
            </button>

            {preference.customImageDataUrl && (
              <button
                type="button"
                className="btn btn-white btn-sm"
                title="Quitar foto personalizada"
                onClick={() =>
                  onChange({
                    presetId: 'crema_dulce',
                    customImageDataUrl: null,
                    overlayOpacity: 0.22,
                  })
                }
              >
                <Trash2 size={15} />
                Quitar
              </button>
            )}
          </div>

          {preference.customImageDataUrl && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '6px' }}>
              <div
                className="custom-bg-preview"
                style={{ backgroundImage: `url("${preference.customImageDataUrl}")` }}
              >
                {preference.presetId !== 'custom' && (
                  <button
                    type="button"
                    className="btn btn-yellow btn-sm"
                    onClick={() => onChange({ ...preference, presetId: 'custom' })}
                  >
                    Usar esta foto
                  </button>
                )}
              </div>

              {preference.presetId === 'custom' && (
                <label className="field" style={{ gap: '4px' }}>
                  <span className="field-label" style={{ fontSize: '0.84rem' }}>
                    Suavizado del fondo ({Math.round(preference.overlayOpacity * 100)}%)
                  </span>
                  <input
                    type="range"
                    min="0"
                    max="60"
                    step="5"
                    value={Math.round(preference.overlayOpacity * 100)}
                    onChange={(e) =>
                      onChange({
                        ...preference,
                        overlayOpacity: Number(e.target.value) / 100,
                      })
                    }
                    style={{ width: '100%', accentColor: '#FF5C8A' }}
                  />
                </label>
              )}
            </div>
          )}

          {error && <div className="notice-box notice-error">{error}</div>}
        </div>

        <button type="button" className="btn btn-mint btn-block" onClick={onClose}>
          <Check size={18} />
          ¡Listo, me encanta!
        </button>
      </div>
    </div>
  );
}
