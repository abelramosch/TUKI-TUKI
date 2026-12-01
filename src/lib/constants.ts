import type { CatAvatarId, CurrencyCode, TransactionType } from './types';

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
  label: string;
  accent: string;
  bgTint: string;
  furPrimary: string;
  furSecondary: string;
  earInner: string;
}

export const CAT_AVATARS: CatAvatarOption[] = [
  {
    id: 'naranja',
    label: 'Mishi Naranja',
    accent: '#FF8A3D',
    bgTint: '#FFE8D1',
    furPrimary: '#FFA23A',
    furSecondary: '#E56D17',
    earInner: '#FFB6C1',
  },
  {
    id: 'calico',
    label: 'Nube Cálico',
    accent: '#FF5C8A',
    bgTint: '#FFE0EC',
    furPrimary: '#FFF7F0',
    furSecondary: '#FF9B42',
    earInner: '#FF8FAB',
  },
  {
    id: 'menta',
    label: 'Tuki Menta',
    accent: '#18C59B',
    bgTint: '#D6FAF0',
    furPrimary: '#63E6BE',
    furSecondary: '#15A583',
    earInner: '#FFD166',
  },
  {
    id: 'lila',
    label: 'Bola Berry',
    accent: '#9B6BFF',
    bgTint: '#ECE2FF',
    furPrimary: '#C09BFF',
    furSecondary: '#7B4AE2',
    earInner: '#FF9EBB',
  },
  {
    id: 'cielo',
    label: 'Mochi Cielo',
    accent: '#38B6FF',
    bgTint: '#DAF2FF',
    furPrimary: '#7DD3FC',
    furSecondary: '#228BE6',
    earInner: '#FFB5C8',
  },
  {
    id: 'limon',
    label: 'Sol Limón',
    accent: '#F59F00',
    bgTint: '#FFF2C2',
    furPrimary: '#FFD43B',
    furSecondary: '#F08C00',
    earInner: '#FF8FAB',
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
  { id: 'mascotas', label: 'Michis', type: 'expense', emoji: '🐾', color: '#FF7849', bg: '#FFE5DA' },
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
    minimumFractionDigits: abs % 1 === 0 && abs >= 1000 && (cur.code === 'COP' || cur.code === 'CLP') ? 0 : 2,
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

export const GOAL_EMOJIS = ['✈️', '🏠', '🐷', '🚗', '💍', '🌴', '🎓', '🐱'] as const;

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

