import type {
  ActivityLog,
  CatAvatarId,
  CategoryBudget,
  CoupleMember,
  CoupleSpace,
  CurrencyCode,
  RecurringExpense,
  SavingsGoal,
  Transaction,
  TransactionReaction,
} from './types';
import { currentMonthKey, getCatOption, todayISO } from './constants';

const STORAGE_KEY = 'tuki_tuki_demo_state_v2';
export const DEMO_CHANNEL_NAME = 'tuki_tuki_live_sync_v2';

export interface DemoState {
  couple: CoupleSpace;
  members: CoupleMember[];
  activeMemberId: string;
  transactions: Transaction[];
  activities: ActivityLog[];
  goals: SavingsGoal[];
  budgets: CategoryBudget[];
  recurringExpenses: RecurringExpense[];
  reactions: TransactionReaction[];
}

function daysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60 * 1000).toISOString().slice(0, 10);
}

function minsAgoISO(mins: number): string {
  return new Date(Date.now() - mins * 60 * 1000).toISOString();
}

export function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function createInitialDemoState(options?: {
  coupleName?: string;
  currency?: CurrencyCode;
  partner1Name?: string;
  partner1Cat?: CatAvatarId;
  partner2Name?: string;
  partner2Cat?: CatAvatarId;
  seedSampleData?: boolean;
}): DemoState {
  const coupleId = 'demo-couple-tuki';
  const p1Id = 'demo-partner-1';
  const p2Id = 'demo-partner-2';

  const p1Name = options?.partner1Name?.trim() || 'Mishi';
  const p1Cat: CatAvatarId = options?.partner1Cat || 'naranja';
  const p2Name = options?.partner2Name?.trim() || 'Nube';
  const p2Cat: CatAvatarId = options?.partner2Cat || 'calico';
  const coupleName = options?.coupleName?.trim() || `${p1Name} & ${p2Name}`;
  const currency: CurrencyCode = options?.currency || 'USD';
  const inviteCode = generateInviteCode();
  const seed = options?.seedSampleData ?? true;

  const members: CoupleMember[] = [
    {
      id: p1Id,
      display_name: p1Name,
      cat_avatar: p1Cat,
      accent_color: getCatOption(p1Cat).accent,
      role: 'owner',
      joined_at: minsAgoISO(240),
    },
    {
      id: p2Id,
      display_name: p2Name,
      cat_avatar: p2Cat,
      accent_color: getCatOption(p2Cat).accent,
      role: 'partner',
      joined_at: minsAgoISO(230),
    },
  ];

  const couple: CoupleSpace = {
    id: coupleId,
    name: coupleName,
    currency_code: currency,
    invite_code: inviteCode,
    created_by: p1Id,
    created_at: minsAgoISO(240),
  };

  if (!seed) {
    return {
      couple,
      members,
      activeMemberId: p1Id,
      transactions: [],
      goals: [],
      budgets: [],
      recurringExpenses: [],
      reactions: [],
      activities: [
        {
          id: `act-${Date.now()}-1`,
          couple_id: coupleId,
          actor_id: p1Id,
          actor_name: p1Name,
          actor_cat: p1Cat,
          action: 'created_space',
          message: `${p1Name} creó el nidito "${coupleName}" (${currency})`,
          created_at: minsAgoISO(1),
        },
        {
          id: `act-${Date.now()}-2`,
          couple_id: coupleId,
          actor_id: p2Id,
          actor_name: p2Name,
          actor_cat: p2Cat,
          action: 'joined',
          message: `${p2Name} se enlazó al espacio compartido`,
          created_at: new Date().toISOString(),
        },
      ],
    };
  }

  const transactions: Transaction[] = [
    {
      id: 'tx-demo-1',
      couple_id: coupleId,
      created_by: p1Id,
      created_by_name: p1Name,
      created_by_cat: p1Cat,
      type: 'income',
      amount: 1200,
      title: 'Aporte quincena fondo común',
      category: 'sueldo',
      notes: 'Mitad del mes para gastos de casa y salidas',
      occurred_at: daysAgo(4),
      created_at: minsAgoISO(190),
    },
    {
      id: 'tx-demo-2',
      couple_id: coupleId,
      created_by: p2Id,
      created_by_name: p2Name,
      created_by_cat: p2Cat,
      type: 'income',
      amount: 1150,
      title: 'Aporte mensual compartido',
      category: 'ahorro',
      notes: 'Incluye extra para escapada de fin de semana',
      occurred_at: daysAgo(3),
      created_at: minsAgoISO(160),
    },
    {
      id: 'tx-demo-3',
      couple_id: coupleId,
      created_by: p2Id,
      created_by_name: p2Name,
      created_by_cat: p2Cat,
      type: 'expense',
      amount: 148.5,
      title: 'Compra semanal en supermercado',
      category: 'supermercado',
      notes: 'Frutas, café, pasta y croquetas',
      occurred_at: daysAgo(2),
      created_at: minsAgoISO(95),
    },
    {
      id: 'tx-demo-4',
      couple_id: coupleId,
      created_by: p1Id,
      created_by_name: p1Name,
      created_by_cat: p1Cat,
      type: 'expense',
      amount: 64.0,
      title: 'Cena de sushi y postres',
      category: 'comida',
      notes: 'Noche de cita del viernes',
      occurred_at: daysAgo(1),
      created_at: minsAgoISO(42),
    },
    {
      id: 'tx-demo-5',
      couple_id: coupleId,
      created_by: p2Id,
      created_by_name: p2Name,
      created_by_cat: p2Cat,
      type: 'expense',
      amount: 85.0,
      title: 'Internet y luz del depa',
      category: 'casa',
      notes: 'Recibo del mes pagado',
      occurred_at: todayISO(),
      created_at: minsAgoISO(12),
    },
  ];

  const goals: SavingsGoal[] = [
    {
      id: 'goal-demo-1',
      couple_id: coupleId,
      title: 'Viaje a la playa',
      emoji: '✈️',
      target_amount: 1200,
      current_amount: 760,
      color: '#FF5C8A',
      created_by: p1Id,
      created_at: minsAgoISO(220),
    },
    {
      id: 'goal-demo-2',
      couple_id: coupleId,
      title: 'Fondo Michi de emergencia',
      emoji: '🐷',
      target_amount: 2000,
      current_amount: 920,
      color: '#18C59B',
      created_by: p2Id,
      created_at: minsAgoISO(200),
    },
  ];

  const budgets: CategoryBudget[] = [
    {
      id: 'bud-demo-1',
      couple_id: coupleId,
      category: 'comida',
      monthly_limit: 200,
      updated_by: p1Id,
    },
    {
      id: 'bud-demo-2',
      couple_id: coupleId,
      category: 'supermercado',
      monthly_limit: 180,
      updated_by: p2Id,
    },
  ];

  const recurringExpenses: RecurringExpense[] = [
    {
      id: 'rec-demo-1',
      couple_id: coupleId,
      title: 'Internet y luz del depa',
      amount: 85,
      category: 'casa',
      due_day: 5,
      last_paid_month: currentMonthKey(),
      created_by: p2Id,
      created_at: minsAgoISO(210),
    },
    {
      id: 'rec-demo-2',
      couple_id: coupleId,
      title: 'Streaming (Netflix + Spotify)',
      amount: 24,
      category: 'entretenimiento',
      due_day: 15,
      last_paid_month: null,
      created_by: p1Id,
      created_at: minsAgoISO(205),
    },
  ];

  const reactions: TransactionReaction[] = [
    {
      id: 'react-demo-1',
      couple_id: coupleId,
      transaction_id: 'tx-demo-4',
      user_id: p2Id,
      user_name: p2Name,
      user_cat: p2Cat,
      emoji: '❤️',
      created_at: minsAgoISO(35),
    },
    {
      id: 'react-demo-2',
      couple_id: coupleId,
      transaction_id: 'tx-demo-3',
      user_id: p1Id,
      user_name: p1Name,
      user_cat: p1Cat,
      emoji: '🐾',
      created_at: minsAgoISO(80),
    },
  ];

  const activities: ActivityLog[] = [
    {
      id: 'act-demo-5',
      couple_id: coupleId,
      actor_id: p2Id,
      actor_name: p2Name,
      actor_cat: p2Cat,
      action: 'added',
      tx_type: 'expense',
      tx_title: 'Internet y luz del depa',
      tx_amount: 85,
      tx_category: 'casa',
      message: `${p2Name} añadió un gasto: Internet y luz del depa`,
      created_at: minsAgoISO(12),
    },
    {
      id: 'act-demo-4',
      couple_id: coupleId,
      actor_id: p1Id,
      actor_name: p1Name,
      actor_cat: p1Cat,
      action: 'added',
      tx_type: 'expense',
      tx_title: 'Cena de sushi y postres',
      tx_amount: 64,
      tx_category: 'comida',
      message: `${p1Name} añadió un gasto: Cena de sushi y postres`,
      created_at: minsAgoISO(42),
    },
    {
      id: 'act-demo-3',
      couple_id: coupleId,
      actor_id: p2Id,
      actor_name: p2Name,
      actor_cat: p2Cat,
      action: 'added',
      tx_type: 'expense',
      tx_title: 'Compra semanal en supermercado',
      tx_amount: 148.5,
      tx_category: 'supermercado',
      message: `${p2Name} añadió un gasto: Compra semanal en supermercado`,
      created_at: minsAgoISO(95),
    },
    {
      id: 'act-demo-2',
      couple_id: coupleId,
      actor_id: p2Id,
      actor_name: p2Name,
      actor_cat: p2Cat,
      action: 'added',
      tx_type: 'income',
      tx_title: 'Aporte mensual compartido',
      tx_amount: 1150,
      tx_category: 'ahorro',
      message: `${p2Name} añadió un ingreso: Aporte mensual compartido`,
      created_at: minsAgoISO(160),
    },
    {
      id: 'act-demo-1',
      couple_id: coupleId,
      actor_id: p1Id,
      actor_name: p1Name,
      actor_cat: p1Cat,
      action: 'added',
      tx_type: 'income',
      tx_title: 'Aporte quincena fondo común',
      tx_amount: 1200,
      tx_category: 'sueldo',
      message: `${p1Name} añadió un ingreso: Aporte quincena fondo común`,
      created_at: minsAgoISO(190),
    },
  ];

  return {
    couple,
    members,
    activeMemberId: p1Id,
    transactions,
    activities,
    goals,
    budgets,
    recurringExpenses,
    reactions,
  };
}

export function loadDemoState(): DemoState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DemoState>;
    if (!parsed.couple || !parsed.members) return null;
    return {
      couple: parsed.couple,
      members: parsed.members,
      activeMemberId: parsed.activeMemberId ?? parsed.members[0]?.id ?? '',
      transactions: parsed.transactions ?? [],
      activities: parsed.activities ?? [],
      goals: parsed.goals ?? [],
      budgets: parsed.budgets ?? [],
      recurringExpenses: parsed.recurringExpenses ?? [],
      reactions: parsed.reactions ?? [],
    };
  } catch {
    return null;
  }
}

export function saveDemoState(state: DemoState, broadcast = true): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    if (broadcast && typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(DEMO_CHANNEL_NAME);
      ch.postMessage({ type: 'SYNC_STATE', state });
      ch.close();
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function clearDemoState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
