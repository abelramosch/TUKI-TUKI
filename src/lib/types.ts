export type CatAvatarId = 'naranja' | 'calico' | 'menta' | 'lila' | 'cielo' | 'limon';

export type CatMood = 'happy' | 'wink' | 'love' | 'alert' | 'panic';

export type CurrencyCode =
  | 'USD'
  | 'MXN'
  | 'PEN'
  | 'COP'
  | 'EUR'
  | 'ARS'
  | 'CLP'
  | 'BRL'
  | 'BOB'
  | 'GTQ';

export type TransactionType = 'income' | 'expense';

export type ReactionEmoji = '❤️' | '🐾' | '🙀' | '🎉';

export type ActivityAction =
  | 'added'
  | 'updated'
  | 'deleted'
  | 'joined'
  | 'created_space'
  | 'updated_currency'
  | 'goal_added'
  | 'goal_funded'
  | 'goal_deleted'
  | 'budget_set'
  | 'fixed_paid'
  | 'reacted';

export interface Profile {
  id: string;
  display_name: string;
  cat_avatar: CatAvatarId;
  accent_color: string;
}

export interface CoupleMember extends Profile {
  role: 'owner' | 'partner';
  joined_at: string;
}

export interface CoupleSpace {
  id: string;
  name: string;
  currency_code: CurrencyCode;
  invite_code: string;
  created_by: string;
  created_at: string;
}

export interface Transaction {
  id: string;
  couple_id: string;
  created_by: string;
  created_by_name: string;
  created_by_cat: CatAvatarId;
  type: TransactionType;
  amount: number;
  title: string;
  category: string;
  notes?: string | null;
  occurred_at: string; // YYYY-MM-DD
  created_at: string;
  updated_at?: string;
}

export interface SavingsGoal {
  id: string;
  couple_id: string;
  title: string;
  emoji: string;
  target_amount: number;
  current_amount: number;
  color: string;
  created_by: string;
  created_at: string;
  updated_at?: string;
}

export interface CategoryBudget {
  id: string;
  couple_id: string;
  category: string;
  monthly_limit: number;
  updated_by?: string | null;
  updated_at?: string;
}

export interface RecurringExpense {
  id: string;
  couple_id: string;
  title: string;
  amount: number;
  category: string;
  due_day: number;
  last_paid_month?: string | null; // YYYY-MM
  created_by: string;
  created_at: string;
}

export interface TransactionReaction {
  id: string;
  couple_id: string;
  transaction_id: string;
  user_id: string;
  user_name: string;
  user_cat: CatAvatarId;
  emoji: ReactionEmoji;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  couple_id: string;
  actor_id: string;
  actor_name: string;
  actor_cat: CatAvatarId;
  action: ActivityAction;
  tx_type?: TransactionType | null;
  tx_title?: string | null;
  tx_amount?: number | null;
  tx_category?: string | null;
  message: string;
  created_at: string;
}

export interface ToastNotice {
  id: string;
  title: string;
  subtitle?: string;
  cat?: CatAvatarId;
  tone: 'pink' | 'mint' | 'yellow' | 'coral';
}
