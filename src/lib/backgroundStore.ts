import { BACKGROUND_THEMES } from './constants';
import type { BackgroundPreference } from './types';

const BG_STORAGE_KEY = 'tuki_tuki_bg_pref_v1';

export const DEFAULT_BG_PREF: BackgroundPreference = {
  presetId: 'crema_dulce',
  customImageDataUrl: null,
  overlayOpacity: 0.22,
};

export function loadBackgroundPreference(): BackgroundPreference {
  if (typeof window === 'undefined') return DEFAULT_BG_PREF;
  try {
    const raw = window.localStorage.getItem(BG_STORAGE_KEY);
    if (!raw) return DEFAULT_BG_PREF;
    const parsed = JSON.parse(raw) as Partial<BackgroundPreference>;
    return {
      presetId: parsed.presetId ?? 'crema_dulce',
      customImageDataUrl: parsed.customImageDataUrl ?? null,
      overlayOpacity:
        typeof parsed.overlayOpacity === 'number'
          ? Math.min(0.65, Math.max(0, parsed.overlayOpacity))
          : 0.22,
    };
  } catch {
    return DEFAULT_BG_PREF;
  }
}

export function saveBackgroundPreference(pref: BackgroundPreference): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BG_STORAGE_KEY, JSON.stringify(pref));
  } catch {
    // Ignore storage quota errors
  }
}

export function applyBackgroundToDocument(pref: BackgroundPreference): void {
  if (typeof document === 'undefined') return;
  const body = document.body;

  if (pref.presetId === 'custom' && pref.customImageDataUrl) {
    const alpha = Math.min(0.65, Math.max(0, pref.overlayOpacity));
    body.style.backgroundColor = '#FFF8EB';
    body.style.backgroundImage = `linear-gradient(rgba(255, 248, 235, ${alpha}), rgba(255, 248, 235, ${alpha})), url("${pref.customImageDataUrl}")`;
    body.style.backgroundSize = 'cover, cover';
    body.style.backgroundPosition = 'center center, center center';
    body.style.backgroundRepeat = 'no-repeat, no-repeat';
    body.style.backgroundAttachment = 'fixed';
    return;
  }

  const theme =
    BACKGROUND_THEMES.find((t) => t.id === pref.presetId) ?? BACKGROUND_THEMES[0];
  body.style.backgroundColor = theme.bgColor;
  body.style.backgroundImage = theme.bgImage;
  body.style.backgroundSize = theme.bgSize ?? 'auto';
  body.style.backgroundPosition = 'center top';
  body.style.backgroundRepeat = theme.bgSize?.includes('px') ? 'repeat' : 'no-repeat';
  body.style.backgroundAttachment = 'fixed';
}

/**
 * Compress an uploaded gallery photo via HTML5 Canvas so it fits smoothly
 * in localStorage and renders instantaneously on phones.
 */
export function compressGalleryImage(file: File, maxDimension = 1440): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen seleccionada.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('El archivo no parece ser una imagen válida.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          const scale = Math.min(maxDimension / width, maxDimension / height);
          width = Math.max(1, Math.round(width * scale));
          height = Math.max(1, Math.round(height * scale));
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo procesar la imagen.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
