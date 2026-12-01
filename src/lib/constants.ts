import type {
  BackgroundPresetId,
  CatAvatarId,
  CurrencyCode,
  PetSpecies,
  TransactionType,
} from './types';

export interface CurrencyOption {
  code: CurrencyCode;
  symbol: string;
  name: string;
  flag: string;
  locale: string;
}

export const CURRENCIES: CurrencyOption[] = [
  { code: 'USD', symbol: '$', name: 'Dólar (USD)', flag: '🇺🇸', locale: 'en-US' },
  { code: 'MXN', symbol: '$', name: 'Peso Mexicano (MXN)', flag: '🇲🇽', locale: 'es-MX' },
  { code: 'PEN', symbol: 'S/', name: 'Sol Peruano (PEN)', flag: '🇵🇪', locale: 'es-PE' },
  { code: 'COP', symbol: '$', name: 'Peso Colombiano (COP)', flag: '🇨🇴', locale: 'es-CO' },
  { code: 'EUR', symbol: '€', name: 'Euro (EUR)', flag: '🇪🇺', locale: 'es-ES' },
  { code: 'ARS', symbol: '$', name: 'Peso Argentino (ARS)', flag: '🇦🇷', locale: 'es-AR' },
  { code: 'CLP', symbol: '$', name: 'Peso Chileno (CLP)', flag: '🇨🇱', locale: 'es-CL' },
  { code: 'BRL', symbol: 'R$', name: 'Real Brasileño (BRL)', flag: '🇧🇷', locale: 'pt-BR' },
  { code: 'BOB', symbol: 'Bs', name: 'Boliviano (BOB)', flag: '🇧🇴', locale: 'es-BO' },
  { code: 'GTQ', symbol: 'Q', name: 'Quetzal (GTQ)', flag: '🇬🇹', locale: 'es-GT' },
];

export interface CatAvatarOption {
  id: CatAvatarId;
  species: PetSpecies;
  label: string;
  shortName: string;
  accent: string;
  bgTint: string;
  furPrimary: string;
  furSecondary: string;
  earInner: string;
}

export const CAT_AVATARS: CatAvatarOption[] = [
  // Gatos
  {
    id: 'naranja',
    species: 'cat',
    label: 'Gato Naranja',
    shortName: 'Naranja',
    accent: '#FF8A3D',
    bgTint: '#FFE8D1',
    furPrimary: '#FFA23A',
    furSecondary: '#E56D17',
    earInner: '#FFB6C1',
  },
  {
    id: 'calico',
    species: 'cat',
    label: 'Gato Cálico',
    shortName: 'Cálico',
    accent: '#FF5C8A',
    bgTint: '#FFE0EC',
    furPrimary: '#FFF7F0',
    furSecondary: '#FF9B42',
    earInner: '#FF8FAB',
  },
  {
    id: 'menta',
    species: 'cat',
    label: 'Gato Menta',
    shortName: 'Menta',
    accent: '#18C59B',
    bgTint: '#D6FAF0',
    furPrimary: '#63E6BE',
    furSecondary: '#15A583',
    earInner: '#FFD166',
  },
  {
    id: 'lila',
    species: 'cat',
    label: 'Gato Berry',
    shortName: 'Berry',
    accent: '#9B6BFF',
    bgTint: '#ECE2FF',
    furPrimary: '#C09BFF',
    furSecondary: '#7B4AE2',
    earInner: '#FF9EBB',
  },
  {
    id: 'cielo',
    species: 'cat',
    label: 'Gato Cielo',
    shortName: 'Cielo',
    accent: '#38B6FF',
    bgTint: '#DAF2FF',
    furPrimary: '#7DD3FC',
    furSecondary: '#228BE6',
    earInner: '#FFB5C8',
  },
  {
    id: 'limon',
    species: 'cat',
    label: 'Gato Limón',
    shortName: 'Limón',
    accent: '#F59F00',
    bgTint: '#FFF2C2',
    furPrimary: '#FFD43B',
    furSecondary: '#F08C00',
    earInner: '#FF8FAB',
  },

  // Perros
  {
    id: 'perro_shiba',
    species: 'dog',
    label: 'Shiba Sol',
    shortName: 'Shiba',
    accent: '#FF8A3D',
    bgTint: '#FFEED4',
    furPrimary: '#F7A145',
    furSecondary: '#FFF4E4',
    earInner: '#FFB3C1',
  },
  {
    id: 'perro_dalmata',
    species: 'dog',
    label: 'Perrito Manchas',
    shortName: 'Manchas',
    accent: '#FF5C8A',
    bgTint: '#FFE3EE',
    furPrimary: '#FFFFFF',
    furSecondary: '#2B1435',
    earInner: '#FFA6C1',
  },
  {
    id: 'perro_corgi',
    species: 'dog',
    label: 'Corgi Canela',
    shortName: 'Corgi',
    accent: '#F59F00',
    bgTint: '#FFF1C7',
    furPrimary: '#F4A261',
    furSecondary: '#FFF8EC',
    earInner: '#FF9EB5',
  },
  {
    id: 'perro_husky',
    species: 'dog',
    label: 'Husky Nieve',
    shortName: 'Husky',
    accent: '#38B6FF',
    bgTint: '#DCF3FF',
    furPrimary: '#86BBD8',
    furSecondary: '#FFFFFF',
    earInner: '#FFB5C8',
  },
  {
    id: 'perro_pug',
    species: 'dog',
    label: 'Pug Moka',
    shortName: 'Pug',
    accent: '#9B6BFF',
    bgTint: '#EFE6FF',
    furPrimary: '#E9C496',
    furSecondary: '#5A3E36',
    earInner: '#D4A373',
  },
  {
    id: 'perro_fresa',
    species: 'dog',
    label: 'Poodle Fresa',
    shortName: 'Fresa',
    accent: '#FF477E',
    bgTint: '#FFE0EC',
    furPrimary: '#FF9EBB',
    furSecondary: '#FF5C8A',
    earInner: '#FFE0EC',
  },
];

export interface BackgroundThemeOption {
  id: Exclude<BackgroundPresetId, 'custom'>;
  label: string;
  emoji: string;
  bgColor: string;
  bgImage: string;
  bgSize?: string;
  previewSwatch: string;
}

// Inline playful SVG paw-and-heart tile encoded as data URI (zero external requests)
const PAW_PATTERN_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">
    <g fill="#FF5C8A" opacity="0.14">
      <circle cx="24" cy="24" r="6"/>
      <circle cx="16" cy="14" r="3.2"/>
      <circle cx="24" cy="11" r="3.2"/>
      <circle cx="32" cy="14" r="3.2"/>
    </g>
    <g fill="#18C59B" opacity="0.16">
      <circle cx="72" cy="68" r="6"/>
      <circle cx="64" cy="58" r="3.2"/>
      <circle cx="72" cy="55" r="3.2"/>
      <circle cx="80" cy="58" r="3.2"/>
    </g>
    <path d="M72 22 C72 17, 79 17, 79 22 C79 26, 72 30, 72 30 C72 30, 65 26, 65 22 C65 17, 72 17, 72 22 Z" fill="#FFC93C" opacity="0.28"/>
    <path d="M24 72 C24 68, 30 68, 30 72 C30 75, 24 79, 24 79 C24 79, 18 75, 18 72 C18 68, 24 68, 24 72 Z" fill="#38B6FF" opacity="0.22"/>
  </svg>`
);

const STARS_PATTERN_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
    <circle cx="18" cy="22" r="2.2" fill="#FFD43B" opacity="0.85"/>
    <circle cx="92" cy="34" r="1.8" fill="#FF8FAB" opacity="0.8"/>
    <circle cx="56" cy="84" r="2.5" fill="#63E6BE" opacity="0.75"/>
    <circle cx="104" cy="96" r="1.6" fill="#FFFFFF" opacity="0.7"/>
    <path d="M62 18 L64 24 L70 26 L64 28 L62 34 L60 28 L54 26 L60 24 Z" fill="#FFD43B" opacity="0.7"/>
    <path d="M24 90 L25.5 94 L29.5 95.5 L25.5 97 L24 101 L22.5 97 L18.5 95.5 L22.5 94 Z" fill="#FFFFFF" opacity="0.55"/>
  </svg>`
);

export const BACKGROUND_THEMES: BackgroundThemeOption[] = [
  {
    id: 'crema_dulce',
    label: 'Crema Dulce',
    emoji: '🧁',
    bgColor: '#FFF8EB',
    bgImage:
      'radial-gradient(circle at 12% 10%, rgba(255, 92, 138, 0.14) 0%, transparent 32%), radial-gradient(circle at 90% 12%, rgba(255, 201, 60, 0.22) 0%, transparent 34%), radial-gradient(circle at 82% 85%, rgba(24, 197, 155, 0.14) 0%, transparent 36%), radial-gradient(circle at 14% 84%, rgba(56, 182, 255, 0.12) 0%, transparent 32%)',
    previewSwatch: 'linear-gradient(135deg, #FFF8EB 0%, #FFE1EC 50%, #FFF2C2 100%)',
  },
  {
    id: 'huellitas_pop',
    label: 'Huellitas Pop',
    emoji: '🐾',
    bgColor: '#FFF7EC',
    bgImage: `url("data:image/svg+xml,${PAW_PATTERN_SVG}")`,
    bgSize: '96px 96px',
    previewSwatch: 'linear-gradient(135deg, #FFF7EC 0%, #FFE0EB 55%, #D6FAF0 100%)',
  },
  {
    id: 'cielo_algodon',
    label: 'Cielo Algodón',
    emoji: '☁️',
    bgColor: '#EBF8FF',
    bgImage:
      'linear-gradient(160deg, #D6F1FF 0%, #FFF1F7 52%, #FFF7D6 100%)',
    previewSwatch: 'linear-gradient(135deg, #8CD8FF 0%, #FFD6E8 55%, #FFF2B8 100%)',
  },
  {
    id: 'menta_fresca',
    label: 'Menta Fresca',
    emoji: '🌿',
    bgColor: '#E6FCF5',
    bgImage:
      'linear-gradient(145deg, #CCF9EB 0%, #FFFCE8 55%, #DDF4FF 100%)',
    previewSwatch: 'linear-gradient(135deg, #63E6BE 0%, #FFF3B0 60%, #99E2FF 100%)',
  },
  {
    id: 'durazno_pop',
    label: 'Durazno Pop',
    emoji: '🍑',
    bgColor: '#FFF0E5',
    bgImage:
      'linear-gradient(145deg, #FFD8C2 0%, #FFE5EC 50%, #FFF3BF 100%)',
    previewSwatch: 'linear-gradient(135deg, #FF9E7D 0%, #FFB8D0 55%, #FFE066 100%)',
  },
  {
    id: 'lavanda_cute',
    label: 'Lavanda Kawaii',
    emoji: '🌸',
    bgColor: '#F4EDFF',
    bgImage:
      'linear-gradient(150deg, #E7D6FF 0%, #FFE3F0 52%, #FFF6D6 100%)',
    previewSwatch: 'linear-gradient(135deg, #C7A6FF 0%, #FFBDD8 55%, #FFE699 100%)',
  },
  {
    id: 'noche_estelar',
    label: 'Noche Estelar',
    emoji: '🌙',
    bgColor: '#25173D',
    bgImage: `url("data:image/svg+xml,${STARS_PATTERN_SVG}"), linear-gradient(160deg, #25173D 0%, #3A225C 55%, #231942 100%)`,
    bgSize: '120px 120px, cover',
    previewSwatch: 'linear-gradient(135deg, #25173D 0%, #4C2A78 60%, #FF5C8A 100%)',
  },
];

export interface CategoryOption {
  id: string;
  label: string;
  type: TransactionType;
  emoji: string;
  color: string;
  bg: string;
}

export const CATEGORIES: CategoryOption[] = [
  // Gastos
  { id: 'comida', label: 'Comida y Citas', type: 'expense', emoji: '🍣', color: '#FF5C8A', bg: '#FFE0EB' },
  { id: 'supermercado', label: 'Supermercado', type: 'expense', emoji: '🛒', color: '#FF8A3D', bg: '#FFE8D4' },
  { id: 'casa', label: 'Casa y Servicios', type: 'expense', emoji: '🏠', color: '#38B6FF', bg: '#DAF1FF' },
  { id: 'transporte', label: 'Transporte', type: 'expense', emoji: '🚕', color: '#9B6BFF', bg: '#EBE0FF' },
  { id: 'compras', label: 'Gustitos', type: 'expense', emoji: '🛍️', color: '#FF477E', bg: '#FFDCE7' },
  { id: 'entretenimiento', label: 'Cine y Planes', type: 'expense', emoji: '🎮', color: '#F59F00', bg: '#FFF1C2' },
  { id: 'salud', label: 'Salud', type: 'expense', emoji: '💊', color: '#18C59B', bg: '#D7FAF0' },
  { id: 'mascotas', label: 'Mascotas', type: 'expense', emoji: '🐾', color: '#FF7849', bg: '#FFE5DA' },
  { id: 'ahorro_gasto', label: 'Ahorros', type: 'expense', emoji: '🐷', color: '#18C59B', bg: '#D6FAF0' },
  { id: 'otros_gasto', label: 'Otros gastos', type: 'expense', emoji: '✨', color: '#7D6B91', bg: '#EFEAF5' },

  // Ingresos
  { id: 'sueldo', label: 'Sueldo', type: 'income', emoji: '💼', color: '#18C59B', bg: '#D6FAF0' },
  { id: 'extra', label: 'Ingreso Extra', type: 'income', emoji: '🌟', color: '#F59F00', bg: '#FFF2C2' },
  { id: 'ahorro', label: 'Aporte Común', type: 'income', emoji: '🐷', color: '#38B6FF', bg: '#DBF1FF' },
  { id: 'regalo', label: 'Regalo / Bono', type: 'income', emoji: '🎁', color: '#FF5C8A', bg: '#FFE0EB' },
  { id: 'otros_ingreso', label: 'Otros ingresos', type: 'income', emoji: '🪙', color: '#9B6BFF', bg: '#ECE2FF' },
];

export function getCurrencyOption(code: string): CurrencyOption {
  return CURRENCIES.find((c) => c.code === code) ?? CURRENCIES[0];
}

export function getCatOption(id: string): CatAvatarOption {
  return CAT_AVATARS.find((c) => c.id === id) ?? CAT_AVATARS[0];
}

export function getCategoryOption(id: string): CategoryOption {
  return (
    CATEGORIES.find((c) => c.id === id) ?? {
      id,
      label: id,
      type: 'expense',
      emoji: '🐾',
      color: '#FF5C8A',
      bg: '#FFE0EB',
    }
  );
}

export function formatMoney(amount: number, currencyCode: string): string {
  const cur = getCurrencyOption(currencyCode);
  const abs = Math.abs(amount);
  const formatted = new Intl.NumberFormat(cur.locale, {
    minimumFractionDigits:
      abs % 1 === 0 && abs >= 1000 && (cur.code === 'COP' || cur.code === 'CLP') ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(abs);
  return `${amount < 0 ? '-' : ''}${cur.symbol}${formatted}`;
}

export function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const sec = Math.max(0, Math.floor(diffMs / 1000));
  if (sec < 15) return 'ahora mismo';
  if (sec < 60) return `hace ${sec}s`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `hace ${min} min`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `hace ${hr} h`;
  const days = Math.floor(hr / 24);
  if (days === 1) return 'ayer';
  return `hace ${days} días`;
}

export function formatShortDate(yyyyMmDd: string): string {
  const [y, m, d] = yyyyMmDd.split('-').map(Number);
  if (!y || !m || !d) return yyyyMmDd;
  const date = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' }).format(date);
}

export function todayISO(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60 * 1000);
  return local.toISOString().slice(0, 10);
}

export function currentMonthKey(): string {
  return todayISO().slice(0, 7); // YYYY-MM
}

export function daysLeftInCurrentMonth(): number {
  const now = new Date();
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return Math.max(0, lastDay - now.getDate());
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return currentMonthKey();
  const d = new Date(y, m - 1 + deltaMonths, 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  const d = new Date(y, m - 1, 1);
  const label = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(d);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function formatShortMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  const d = new Date(y, m - 1, 1);
  const label = new Intl.DateTimeFormat('es-ES', { month: 'short' }).format(d).replace('.', '');
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export const REACTION_EMOJIS = ['❤️', '🐾', '🙀', '🎉'] as const;

export const GOAL_EMOJIS = ['✈️', '🏠', '🐷', '🚗', '💍', '🌴', '🎓', '🐾'] as const;

export const GOAL_COLORS = ['#FF5C8A', '#18C59B', '#FF8A3D', '#38B6FF', '#9B6BFF', '#F59F00'] as const;

export function downloadTransactionsCsv(
  rows: Array<{
    occurred_at: string;
    type: string;
    title: string;
    category: string;
    amount: number;
    created_by_name: string;
    notes?: string | null;
  }>,
  currencyCode: string,
  filename: string
): void {
  const escapeCsv = (val: string | number | null | undefined) => {
    const str = String(val ?? '');
    if (/[",\n\r;]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headers = ['Fecha', 'Tipo', 'Concepto', 'Categoría', 'Monto', 'Moneda', 'Registrado por', 'Nota'];
  const lines = [
    headers.map(escapeCsv).join(','),
    ...rows.map((tx) =>
      [
        tx.occurred_at,
        tx.type === 'income' ? 'Ingreso' : 'Gasto',
        tx.title,
        getCategoryOption(tx.category).label,
        tx.type === 'income' ? tx.amount.toFixed(2) : (-tx.amount).toFixed(2),
        currencyCode,
        tx.created_by_name,
        tx.notes ?? '',
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];

  // UTF-8 BOM so Excel opens Spanish accents cleanly
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
