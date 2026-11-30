export type CatAvatarId = 'naranja' | 'calico' | 'menta' | 'lila' | 'cielo' | 'limon';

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

export type ActivityAction =
  | 'added'
  | 'updated'
  | 'deleted'
  | 'joined'
  | 'created_space'
  | 'updated_currency';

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
