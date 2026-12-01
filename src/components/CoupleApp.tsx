'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Heart,
  Link2,
  Settings,
  Search,
  TrendingUp,
  TrendingDown,
  Pencil,
  Trash2,
  Activity,
  Receipt,
  Repeat,
  Download,
  Sparkles,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
  Calendar,
  PiggyBank,
  ShieldAlert,
  PieChart,
  Palette,
  Coins,
} from 'lucide-react';
import {
  applyBackgroundToDocument,
  DEFAULT_BG_PREF,
  loadBackgroundPreference,
  saveBackgroundPreference,
} from '@/lib/backgroundStore';
import {
  currentMonthKey,
  daysLeftInCurrentMonth,
  formatMoney,
  formatMonthLabel,
  formatRelativeTime,
  formatShortDate,
  getCatOption,
  getCategoryOption,
  getCurrencyOption,
  REACTION_EMOJIS,
  shiftMonthKey,
  todayISO,
} from '@/lib/constants';
import {
  clearDemoState,
  createInitialDemoState,
  DEMO_CHANNEL_NAME,
  loadDemoState,
  saveDemoState,
  type DemoState,
} from '@/lib/demoStore';
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase';
import type {
  ActivityLog,
  BackgroundPreference,
  CatAvatarId,
  CategoryBudget,
  CoupleMember,
  CoupleSpace,
  CurrencyCode,
  ReactionEmoji,
  RecurringExpense,
  SavingsGoal,
  ToastNotice,
  Transaction,
  TransactionReaction,
} from '@/lib/types';
import { AnalyticsPanel } from './AnalyticsPanel';
import { AppearanceModal } from './AppearanceModal';
import { AuthOnboarding } from './AuthOnboarding';
import { BudgetsPanel } from './BudgetsPanel';
import { CatAvatar } from './CatAvatar';
import { CoinJarAnimationOverlay, type CoinJarCelebration } from './CoinJarAnimationOverlay';
import { GoalsAndBillsPanel } from './GoalsAndBillsPanel';
import { InviteModal } from './InviteModal';
import { MonthEndTransferModal } from './MonthEndTransferModal';
import { SettingsModal } from './SettingsModal';
import { TransactionModal, type TransactionFormValues } from './TransactionModal';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type MainSectionTab = 'transactions' | 'goals' | 'budgets' | 'analytics';

function makeLocalId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

function isMissingTableError(err: { message?: string; code?: string } | null | undefined): boolean {
  if (!err) return false;
  const msg = (err.message ?? '').toLowerCase();
  return (
    err.code === '42P01' ||
    err.code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('schema cache')
  );
}

export function CoupleApp() {
  const [booting, setBooting] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [initialInviteCode, setInitialInviteCode] = useState('');
  const [needsV2Upgrade, setNeedsV2Upgrade] = useState(false);

  // Supabase Auth session state
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [authEmail, setAuthEmail] = useState<string | null>(null);

  // Shared domain state
  const [couple, setCouple] = useState<CoupleSpace | null>(null);
  const [members, setMembers] = useState<CoupleMember[]>([]);
  const [activeMemberId, setActiveMemberId] = useState<string>('');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [budgets, setBudgets] = useState<CategoryBudget[]>([]);
  const [recurringExpenses, setRecurringExpenses] = useState<RecurringExpense[]>([]);
  const [reactions, setReactions] = useState<TransactionReaction[]>([]);

  // Period filter (Point 1: Month picker + "All" toggle)
  const [selectedMonth, setSelectedMonth] = useState<string>(() => currentMonthKey());
  const [periodMode, setPeriodMode] = useState<'month' | 'all'>('month');

  // Navigation & filter UI state
  const [mainTab, setMainTab] = useState<MainSectionTab>('transactions');
  const [mobileTxSubTab, setMobileTxSubTab] = useState<'transactions' | 'activity'>('transactions');
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income'>('all');
  const [personFilter, setPersonFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Modals & Animations
  const [showTxModal, setShowTxModal] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showAppearanceModal, setShowAppearanceModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [dismissedTransferMonths, setDismissedTransferMonths] = useState<Record<string, boolean>>({});
  const [jarCelebration, setJarCelebration] = useState<CoinJarCelebration | null>(null);

  // Background theme / custom gallery wallpaper (persisted per device)
  const [bgPref, setBgPref] = useState<BackgroundPreference>(DEFAULT_BG_PREF);

  useEffect(() => {
    applyBackgroundToDocument(bgPref);
  }, [bgPref]);

  const handleBackgroundChange = useCallback((next: BackgroundPreference) => {
    setBgPref(next);
    saveBackgroundPreference(next);
    applyBackgroundToDocument(next);
  }, []);

  // Toasts & PWA Install
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  const activeMemberRef = useRef<string>('');
  useEffect(() => {
    activeMemberRef.current = activeMemberId;
  }, [activeMemberId]);

  const pushToast = useCallback((notice: Omit<ToastNotice, 'id'>) => {
    const id = makeLocalId('toast');
    setToasts((prev) => [...prev.slice(-2), { ...notice, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4400);
  }, []);

  // Capture PWA beforeinstallprompt
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', onBeforeInstall);
  }, []);

  // Load Supabase couple workspace (core + v2 tables with graceful fallback)
  const loadSupabaseWorkspace = useCallback(
    async (uid: string, throwOnError = false) => {
      const supabase = getSupabaseClient();
      if (!supabase) return;

      const { data: membershipRows, error: membershipErr } = await supabase
        .from('couple_members')
        .select('couple_id, role, joined_at')
        .eq('user_id', uid)
        .order('joined_at', { ascending: false })
        .limit(1);

      if (membershipErr) {
        const msg = membershipErr.message.includes('does not exist')
          ? 'Falta ejecutar supabase/schema.sql en el SQL Editor de Supabase.'
          : membershipErr.message;
        pushToast({
          title: 'Error conectando con Supabase',
          subtitle: msg,
          tone: 'coral',
        });
        if (throwOnError) throw new Error(msg);
        return;
      }

      if (!membershipRows || membershipRows.length === 0) {
        setCouple(null);
        setMembers([]);
        setTransactions([]);
        setActivities([]);
        setGoals([]);
        setBudgets([]);
        setRecurringExpenses([]);
        setReactions([]);
        return;
      }

      const coupleId = membershipRows[0].couple_id as string;

      const [
        coupleRes,
        membersRes,
        txRes,
        actRes,
        goalsRes,
        budgetsRes,
        fixedRes,
        reactionsRes,
      ] = await Promise.all([
        supabase.from('couples').select('*').eq('id', coupleId).single(),
        supabase
          .from('couple_members')
          .select('user_id, role, joined_at')
          .eq('couple_id', coupleId)
          .order('joined_at', { ascending: true }),
        supabase
          .from('transactions')
          .select('*')
          .eq('couple_id', coupleId)
          .order('occurred_at', { ascending: false })
          .order('created_at', { ascending: false }),
        supabase
          .from('activity_logs')
          .select('*')
          .eq('couple_id', coupleId)
          .order('created_at', { ascending: false })
          .limit(80),
        supabase
          .from('savings_goals')
          .select('*')
          .eq('couple_id', coupleId)
          .order('created_at', { ascending: false }),
        supabase.from('category_budgets').select('*').eq('couple_id', coupleId),
        supabase
          .from('recurring_expenses')
          .select('*')
          .eq('couple_id', coupleId)
          .order('due_day', { ascending: true }),
        supabase.from('transaction_reactions').select('*').eq('couple_id', coupleId),
      ]);

      if (coupleRes.error || membersRes.error) {
        const msg =
          coupleRes.error?.message || membersRes.error?.message || 'Error al cargar el espacio.';
        pushToast({
          title: 'No se pudo cargar tu nidito',
          subtitle: msg,
          tone: 'coral',
        });
        if (throwOnError) throw new Error(msg);
        return;
      }

      if (coupleRes.data) {
        setCouple(coupleRes.data as CoupleSpace);
      }

      const memberRows = membersRes.data ?? [];
      const userIds = memberRows.map((r) => String(r.user_id));

      const profileMap = new Map<
        string,
        { display_name: string; cat_avatar: CatAvatarId; accent_color: string }
      >();

      if (userIds.length > 0) {
        const { data: profileRows } = await supabase
          .from('profiles')
          .select('id, display_name, cat_avatar, accent_color')
          .in('id', userIds);

        for (const p of profileRows ?? []) {
          profileMap.set(String(p.id), {
            display_name: String(p.display_name || 'Michi'),
            cat_avatar: (p.cat_avatar as CatAvatarId) || 'naranja',
            accent_color: String(p.accent_color || '#FF8A3D'),
          });
        }
      }

      const mappedMembers: CoupleMember[] = memberRows.map((row) => {
        const id = String(row.user_id);
        const prof = profileMap.get(id);
        return {
          id,
          display_name: prof?.display_name ?? 'Michi',
          cat_avatar: prof?.cat_avatar ?? 'naranja',
          accent_color: prof?.accent_color ?? '#FF8A3D',
          role: (row.role as 'owner' | 'partner') || 'partner',
          joined_at: String(row.joined_at || new Date().toISOString()),
        };
      });

      setMembers(mappedMembers);
      setActiveMemberId(uid);

      if (txRes.data) {
        setTransactions(
          txRes.data.map((t: Record<string, unknown>) => ({
            ...(t as unknown as Transaction),
            amount: Number(t.amount),
          }))
        );
      }

      if (actRes.data) {
        setActivities(
          actRes.data.map((a: Record<string, unknown>) => ({
            ...(a as unknown as ActivityLog),
            tx_amount: a.tx_amount != null ? Number(a.tx_amount) : null,
          }))
        );
      }

      // Check if v2 tables exist cleanly
      const missingV2 =
        isMissingTableError(goalsRes.error) ||
        isMissingTableError(budgetsRes.error) ||
        isMissingTableError(fixedRes.error) ||
        isMissingTableError(reactionsRes.error);
      setNeedsV2Upgrade(missingV2);

      if (goalsRes.data) {
        setGoals(
          goalsRes.data.map((g: Record<string, unknown>) => ({
            ...(g as unknown as SavingsGoal),
            target_amount: Number(g.target_amount),
            current_amount: Number(g.current_amount),
          }))
        );
      }

      if (budgetsRes.data) {
        setBudgets(
          budgetsRes.data.map((b: Record<string, unknown>) => ({
            ...(b as unknown as CategoryBudget),
            monthly_limit: Number(b.monthly_limit),
          }))
        );
      }

      if (fixedRes.data) {
        setRecurringExpenses(
          fixedRes.data.map((r: Record<string, unknown>) => ({
            ...(r as unknown as RecurringExpense),
            amount: Number(r.amount),
            due_day: Number(r.due_day),
          }))
        );
      }

      if (reactionsRes.data) {
        setReactions(reactionsRes.data as TransactionReaction[]);
      }
    },
    [pushToast]
  );

  // Boot effect: check Supabase session or existing Demo state
  useEffect(() => {
    let mounted = true;

    async function init() {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        const urlCode = params.get('invite')?.trim().toUpperCase() || '';
        let resolvedCode = urlCode;
        try {
          if (urlCode) {
            window.sessionStorage.setItem('tuki_pending_invite', urlCode);
          } else {
            resolvedCode = window.sessionStorage.getItem('tuki_pending_invite') || '';
          }
        } catch {
          // Ignore storage restrictions
        }
        if (resolvedCode && mounted) {
          setInitialInviteCode(resolvedCode);
        }
        const savedBg = loadBackgroundPreference();
        if (mounted) {
          setBgPref(savedBg);
          applyBackgroundToDocument(savedBg);
        }
      }

      if (isSupabaseConfigured) {
        const supabase = getSupabaseClient();
        if (supabase) {
          const { data } = await supabase.auth.getSession();
          if (!mounted) return;
          const user = data.session?.user ?? null;
          setAuthUserId(user?.id ?? null);
          setAuthEmail(user?.email ?? null);
          if (user) {
            await loadSupabaseWorkspace(user.id);
          }
          if (mounted) setBooting(false);

          // Keep onAuthStateChange strictly synchronous to avoid GoTrue auth lock deadlocks
          const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
            const nextUser = session?.user ?? null;
            setAuthUserId(nextUser?.id ?? null);
            setAuthEmail(nextUser?.email ?? null);
            if (nextUser) {
              setIsDemoMode(false);
            } else {
              setCouple(null);
              setMembers([]);
              setTransactions([]);
              setActivities([]);
              setGoals([]);
              setBudgets([]);
              setRecurringExpenses([]);
              setReactions([]);
            }
          });

          return () => {
            listener.subscription.unsubscribe();
          };
        }
      }

      const savedDemo = loadDemoState();
      if (savedDemo && mounted) {
        setIsDemoMode(true);
        setCouple(savedDemo.couple);
        setMembers(savedDemo.members);
        setActiveMemberId(savedDemo.activeMemberId);
        setTransactions(savedDemo.transactions);
        setActivities(savedDemo.activities);
        setGoals(savedDemo.goals);
        setBudgets(savedDemo.budgets);
        setRecurringExpenses(savedDemo.recurringExpenses);
        setReactions(savedDemo.reactions);
      }
      if (mounted) setBooting(false);
    }

    const cleanupPromise = init();
    return () => {
      mounted = false;
      cleanupPromise.then((fn) => {
        if (typeof fn === 'function') fn();
      });
    };
  }, [loadSupabaseWorkspace]);

  // Load workspace whenever authenticated user changes (safely outside GoTrue lock)
  useEffect(() => {
    if (!isSupabaseConfigured || isDemoMode || !authUserId || booting) return;
    let active = true;
    const timer = window.setTimeout(() => {
      if (active) {
        void loadSupabaseWorkspace(authUserId);
      }
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [authUserId, isDemoMode, booting, loadSupabaseWorkspace]);

  // Supabase Realtime subscriptions (core + v2 tables)
  useEffect(() => {
    if (isDemoMode || !isSupabaseConfigured || !couple?.id || !authUserId) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;

    const coupleId = couple.id;

    const channel = supabase
      .channel(`tuki-couple-${coupleId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'transactions', filter: `couple_id=eq.${coupleId}` },
        () => {
          void loadSupabaseWorkspace(authUserId);
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'activity_logs', filter: `couple_id=eq.${coupleId}` },
        (payload) => {
          const log = payload.new as ActivityLog;
          setActivities((prev) => {
            if (prev.some((a) => a.id === log.id)) return prev;
            return [{ ...log, tx_amount: log.tx_amount != null ? Number(log.tx_amount) : null }, ...prev];
          });

          if (log.actor_id !== activeMemberRef.current) {
            void loadSupabaseWorkspace(authUserId);

            const tone =
              log.action === 'deleted' || log.action === 'goal_deleted'
                ? 'coral'
                : log.tx_type === 'income' || log.action === 'goal_funded' || log.action === 'goal_added'
                  ? 'mint'
                  : log.action === 'updated' || log.action === 'budget_set'
                    ? 'yellow'
                    : 'pink';
            pushToast({
              title: log.message,
              subtitle:
                log.tx_amount != null
                  ? formatMoney(Number(log.tx_amount), couple.currency_code)
                  : 'Actualizado en tiempo real',
              cat: log.actor_cat,
              tone,
            });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'couple_members', filter: `couple_id=eq.${coupleId}` },
        () => {
          void loadSupabaseWorkspace(authUserId);
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'profiles' },
        () => {
          void loadSupabaseWorkspace(authUserId);
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'couples', filter: `id=eq.${coupleId}` },
        (payload) => {
          setCouple(payload.new as CoupleSpace);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'savings_goals', filter: `couple_id=eq.${coupleId}` },
        () => {
          void loadSupabaseWorkspace(authUserId);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'category_budgets', filter: `couple_id=eq.${coupleId}` },
        () => {
          void loadSupabaseWorkspace(authUserId);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'recurring_expenses', filter: `couple_id=eq.${coupleId}` },
        () => {
          void loadSupabaseWorkspace(authUserId);
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'transaction_reactions', filter: `couple_id=eq.${coupleId}` },
        () => {
          void loadSupabaseWorkspace(authUserId);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isDemoMode, couple?.id, couple?.currency_code, authUserId, loadSupabaseWorkspace, pushToast]);

  // Resync workspace automatically when returning to the PWA from background/sleep on mobile
  useEffect(() => {
    if (isDemoMode || !isSupabaseConfigured || !couple?.id || !authUserId) return;
    const handleForeground = () => {
      if (document.visibilityState === 'visible') {
        void loadSupabaseWorkspace(authUserId);
      }
    };
    const handleFocus = () => {
      void loadSupabaseWorkspace(authUserId);
    };
    document.addEventListener('visibilitychange', handleForeground);
    window.addEventListener('focus', handleFocus);
    return () => {
      document.removeEventListener('visibilitychange', handleForeground);
      window.removeEventListener('focus', handleFocus);
    };
  }, [isDemoMode, couple?.id, authUserId, loadSupabaseWorkspace]);

  // Demo Mode cross-tab BroadcastChannel + storage sync
  useEffect(() => {
    if (!isDemoMode || typeof window === 'undefined') return;

    const applyRemoteState = (remote: DemoState) => {
      setCouple(remote.couple);
      setMembers(remote.members);
      setTransactions(remote.transactions);
      setGoals(remote.goals ?? []);
      setBudgets(remote.budgets ?? []);
      setRecurringExpenses(remote.recurringExpenses ?? []);
      setReactions(remote.reactions ?? []);
      setActivities((prev) => {
        const newest = remote.activities[0];
        if (newest && prev[0]?.id !== newest.id) {
          pushToast({
            title: newest.message,
            subtitle:
              newest.tx_amount != null
                ? formatMoney(newest.tx_amount, remote.couple.currency_code)
                : 'Sincronizado en vivo',
            cat: newest.actor_cat,
            tone: newest.action === 'deleted' ? 'coral' : newest.tx_type === 'income' ? 'mint' : 'pink',
          });
        }
        return remote.activities;
      });
    };

    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      bc = new BroadcastChannel(DEMO_CHANNEL_NAME);
      bc.onmessage = (event) => {
        if (event.data?.type === 'SYNC_STATE' && event.data.state) {
          applyRemoteState(event.data.state as DemoState);
        }
      };
    }

    const onStorage = () => {
      const fresh = loadDemoState();
      if (fresh) applyRemoteState(fresh);
    };
    window.addEventListener('storage', onStorage);

    return () => {
      if (bc) bc.close();
      window.removeEventListener('storage', onStorage);
    };
  }, [isDemoMode, pushToast]);

  const currentMember = useMemo(() => {
    return members.find((m) => m.id === activeMemberId) ?? members[0] ?? null;
  }, [members, activeMemberId]);

  // Persist helper for Demo Mode
  const commitDemo = useCallback(
    (next: Partial<DemoState>) => {
      const nextState: DemoState = {
        couple: next.couple ?? (couple as CoupleSpace),
        members: next.members ?? members,
        activeMemberId: next.activeMemberId ?? activeMemberId,
        transactions: next.transactions ?? transactions,
        activities: next.activities ?? activities,
        goals: next.goals ?? goals,
        budgets: next.budgets ?? budgets,
        recurringExpenses: next.recurringExpenses ?? recurringExpenses,
        reactions: next.reactions ?? reactions,
      };
      setCouple(nextState.couple);
      setMembers(nextState.members);
      setActiveMemberId(nextState.activeMemberId);
      setTransactions(nextState.transactions);
      setActivities(nextState.activities);
      setGoals(nextState.goals);
      setBudgets(nextState.budgets);
      setRecurringExpenses(nextState.recurringExpenses);
      setReactions(nextState.reactions);
      saveDemoState(nextState, true);
    },
    [couple, members, activeMemberId, transactions, activities, goals, budgets, recurringExpenses, reactions]
  );

  // Start Demo from Onboarding
  const handleStartDemo = (options: {
    coupleName: string;
    currency: CurrencyCode;
    partner1Name: string;
    partner1Cat: CatAvatarId;
    partner2Name: string;
    partner2Cat: CatAvatarId;
    seedSampleData: boolean;
  }) => {
    const initial = createInitialDemoState(options);
    setIsDemoMode(true);
    setCouple(initial.couple);
    setMembers(initial.members);
    setActiveMemberId(initial.activeMemberId);
    setTransactions(initial.transactions);
    setActivities(initial.activities);
    setGoals(initial.goals);
    setBudgets(initial.budgets);
    setRecurringExpenses(initial.recurringExpenses);
    setReactions(initial.reactions);
    saveDemoState(initial, true);
    pushToast({
      title: `¡Bienvenidos a ${initial.couple.name}!`,
      subtitle: `Moneda configurada en ${initial.couple.currency_code}`,
      cat: initial.members[0].cat_avatar,
      tone: 'pink',
    });
  };

  // Switch active partner in Demo Mode
  const handleSwitchDemoPartner = () => {
    if (!isDemoMode || members.length < 2) return;
    const other = members.find((m) => m.id !== activeMemberId) ?? members[0];
    setActiveMemberId(other.id);
    commitDemo({ activeMemberId: other.id });
    pushToast({
      title: `Ahora actúas como ${other.display_name}`,
      subtitle: 'Lo que añadas o quites aparecerá con su gatito',
      cat: other.cat_avatar,
      tone: 'yellow',
    });
  };

  // Helper to show clear error when v2 migration hasn't been executed yet
  const handleV2Error = (err: { message?: string; code?: string } | null | undefined, fallback: string) => {
    if (isMissingTableError(err)) {
      setNeedsV2Upgrade(true);
      pushToast({
        title: 'Falta activar las tablas v2 en Supabase',
        subtitle: 'Ejecuta supabase/upgrade_v2.sql en tu SQL Editor de Supabase.',
        tone: 'yellow',
      });
      return;
    }
    pushToast({
      title: fallback,
      subtitle: err?.message,
      tone: 'coral',
    });
  };

  // ============================================================================
  // CRUD: Transactions
  // ============================================================================
  const handleSaveTransaction = async (values: TransactionFormValues) => {
    if (!couple || !currentMember) return;
    const actionWord = values.type === 'income' ? 'ingreso' : 'gasto';

    if (isDemoMode) {
      if (editingTx) {
        const updatedTx: Transaction = {
          ...editingTx,
          ...values,
          updated_at: new Date().toISOString(),
        };
        const nextTxs = transactions.map((t) => (t.id === editingTx.id ? updatedTx : t));
        const newLog: ActivityLog = {
          id: makeLocalId('act'),
          couple_id: couple.id,
          actor_id: currentMember.id,
          actor_name: currentMember.display_name,
          actor_cat: currentMember.cat_avatar,
          action: 'updated',
          tx_type: values.type,
          tx_title: values.title,
          tx_amount: values.amount,
          tx_category: values.category,
          message: `${currentMember.display_name} editó el ${actionWord}: ${values.title}`,
          created_at: new Date().toISOString(),
        };
        commitDemo({ transactions: nextTxs, activities: [newLog, ...activities] });
        pushToast({
          title: 'Movimiento actualizado',
          subtitle: `${values.title} · ${formatMoney(values.amount, couple.currency_code)}`,
          cat: currentMember.cat_avatar,
          tone: 'yellow',
        });
      } else {
        const newTx: Transaction = {
          id: makeLocalId('tx'),
          couple_id: couple.id,
          created_by: currentMember.id,
          created_by_name: currentMember.display_name,
          created_by_cat: currentMember.cat_avatar,
          type: values.type,
          amount: values.amount,
          title: values.title,
          category: values.category,
          notes: values.notes || null,
          occurred_at: values.occurred_at,
          created_at: new Date().toISOString(),
        };
        const newLog: ActivityLog = {
          id: makeLocalId('act'),
          couple_id: couple.id,
          actor_id: currentMember.id,
          actor_name: currentMember.display_name,
          actor_cat: currentMember.cat_avatar,
          action: 'added',
          tx_type: values.type,
          tx_title: values.title,
          tx_amount: values.amount,
          tx_category: values.category,
          message: `${currentMember.display_name} añadió un ${actionWord}: ${values.title}`,
          created_at: new Date().toISOString(),
        };
        commitDemo({
          transactions: [newTx, ...transactions],
          activities: [newLog, ...activities],
        });
        pushToast({
          title: `${currentMember.display_name} añadió un ${actionWord}`,
          subtitle: `${values.title} · ${formatMoney(values.amount, couple.currency_code)}`,
          cat: currentMember.cat_avatar,
          tone: values.type === 'income' ? 'mint' : 'pink',
        });
      }
      setEditingTx(null);
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase || !authUserId) return;

    if (editingTx) {
      const { error } = await supabase
        .from('transactions')
        .update({
          type: values.type,
          amount: values.amount,
          title: values.title,
          category: values.category,
          occurred_at: values.occurred_at,
          notes: values.notes || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', editingTx.id);
      if (error) throw new Error(error.message);

      await supabase.from('activity_logs').insert({
        couple_id: couple.id,
        actor_id: authUserId,
        actor_name: currentMember.display_name,
        actor_cat: currentMember.cat_avatar,
        action: 'updated',
        tx_type: values.type,
        tx_title: values.title,
        tx_amount: values.amount,
        tx_category: values.category,
        message: `${currentMember.display_name} editó el ${actionWord}: ${values.title}`,
      });

      pushToast({
        title: 'Movimiento actualizado',
        subtitle: `${values.title} · ${formatMoney(values.amount, couple.currency_code)}`,
        cat: currentMember.cat_avatar,
        tone: 'yellow',
      });
    } else {
      const { error } = await supabase.from('transactions').insert({
        couple_id: couple.id,
        created_by: authUserId,
        created_by_name: currentMember.display_name,
        created_by_cat: currentMember.cat_avatar,
        type: values.type,
        amount: values.amount,
        title: values.title,
        category: values.category,
        occurred_at: values.occurred_at,
        notes: values.notes || null,
      });
      if (error) throw new Error(error.message);

      await supabase.from('activity_logs').insert({
        couple_id: couple.id,
        actor_id: authUserId,
        actor_name: currentMember.display_name,
        actor_cat: currentMember.cat_avatar,
        action: 'added',
        tx_type: values.type,
        tx_title: values.title,
        tx_amount: values.amount,
        tx_category: values.category,
        message: `${currentMember.display_name} añadió un ${actionWord}: ${values.title}`,
      });

      pushToast({
        title: `Añadiste un ${actionWord}`,
        subtitle: `${values.title} · ${formatMoney(values.amount, couple.currency_code)}`,
        cat: currentMember.cat_avatar,
        tone: values.type === 'income' ? 'mint' : 'pink',
      });
    }

    setEditingTx(null);
    await loadSupabaseWorkspace(authUserId);
  };

  const handleDeleteTransaction = async (tx: Transaction) => {
    if (!couple || !currentMember) return;
    setConfirmDeleteId(null);

    const actionWord = tx.type === 'income' ? 'ingreso' : 'gasto';
    const message = `${currentMember.display_name} eliminó el ${actionWord}: ${tx.title}`;

    if (isDemoMode) {
      const nextTxs = transactions.filter((t) => t.id !== tx.id);
      const nextReacts = reactions.filter((r) => r.transaction_id !== tx.id);
      const newLog: ActivityLog = {
        id: makeLocalId('act'),
        couple_id: couple.id,
        actor_id: currentMember.id,
        actor_name: currentMember.display_name,
        actor_cat: currentMember.cat_avatar,
        action: 'deleted',
        tx_type: tx.type,
        tx_title: tx.title,
        tx_amount: tx.amount,
        tx_category: tx.category,
        message,
        created_at: new Date().toISOString(),
      };
      commitDemo({ transactions: nextTxs, reactions: nextReacts, activities: [newLog, ...activities] });
      pushToast({
        title: message,
        subtitle: formatMoney(tx.amount, couple.currency_code),
        cat: currentMember.cat_avatar,
        tone: 'coral',
      });
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase || !authUserId) return;

    const { error } = await supabase.from('transactions').delete().eq('id', tx.id);
    if (error) {
      pushToast({ title: 'No se pudo eliminar', subtitle: error.message, tone: 'coral' });
      return;
    }

    await supabase.from('activity_logs').insert({
      couple_id: couple.id,
      actor_id: authUserId,
      actor_name: currentMember.display_name,
      actor_cat: currentMember.cat_avatar,
      action: 'deleted',
      tx_type: tx.type,
      tx_title: tx.title,
      tx_amount: tx.amount,
      tx_category: tx.category,
      message,
    });

    pushToast({
      title: `Eliminaste el ${actionWord}`,
      subtitle: `${tx.title} · ${formatMoney(tx.amount, couple.currency_code)}`,
      cat: currentMember.cat_avatar,
      tone: 'coral',
    });

    await loadSupabaseWorkspace(authUserId);
  };

  // ============================================================================
  // POINT 6: Quick Reactions on Transactions
  // ============================================================================
  const handleToggleReaction = async (tx: Transaction, emoji: ReactionEmoji) => {
    if (!couple || !currentMember) return;

    const existing = reactions.find(
      (r) =>
        r.transaction_id === tx.id &&
        r.user_id === currentMember.id &&
        r.emoji === emoji
    );

    if (isDemoMode) {
      if (existing) {
        commitDemo({ reactions: reactions.filter((r) => r.id !== existing.id) });
      } else {
        const newReaction: TransactionReaction = {
          id: makeLocalId('react'),
          couple_id: couple.id,
          transaction_id: tx.id,
          user_id: currentMember.id,
          user_name: currentMember.display_name,
          user_cat: currentMember.cat_avatar,
          emoji,
          created_at: new Date().toISOString(),
        };
        const newLog: ActivityLog = {
          id: makeLocalId('act'),
          couple_id: couple.id,
          actor_id: currentMember.id,
          actor_name: currentMember.display_name,
          actor_cat: currentMember.cat_avatar,
          action: 'reacted',
          tx_title: tx.title,
          message: `${currentMember.display_name} reaccionó ${emoji} a "${tx.title}"`,
          created_at: new Date().toISOString(),
        };
        commitDemo({
          reactions: [...reactions, newReaction],
          activities: [newLog, ...activities],
        });
      }
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase || !authUserId) return;

    if (existing) {
      const { error } = await supabase.from('transaction_reactions').delete().eq('id', existing.id);
      if (error) {
        handleV2Error(error, 'No se pudo quitar la reacción');
        return;
      }
      setReactions((prev) => prev.filter((r) => r.id !== existing.id));
    } else {
      const { data, error } = await supabase
        .from('transaction_reactions')
        .insert({
          couple_id: couple.id,
          transaction_id: tx.id,
          user_id: authUserId,
          user_name: currentMember.display_name,
          user_cat: currentMember.cat_avatar,
          emoji,
        })
        .select()
        .single();
      if (error) {
        handleV2Error(error, 'No se pudo guardar la reacción');
        return;
      }
      if (data) {
        setReactions((prev) => [...prev, data as TransactionReaction]);
      }
      await supabase.from('activity_logs').insert({
        couple_id: couple.id,
        actor_id: authUserId,
        actor_name: currentMember.display_name,
        actor_cat: currentMember.cat_avatar,
        action: 'reacted',
        tx_title: tx.title,
        message: `${currentMember.display_name} reaccionó ${emoji} a "${tx.title}"`,
      });
    }
  };

  // ============================================================================
  // POINT 3: Savings Goals ("Alcancías Michi")
  // ============================================================================
  const handleCreateGoal = async (input: {
    title: string;
    emoji: string;
    target_amount: number;
    current_amount: number;
    color: string;
  }) => {
    if (!couple || !currentMember) return;
    const msg = `${currentMember.display_name} creó la alcancía ${input.emoji} "${input.title}"`;

    if (isDemoMode) {
      const newGoal: SavingsGoal = {
        id: makeLocalId('goal'),
        couple_id: couple.id,
        ...input,
        created_by: currentMember.id,
        created_at: new Date().toISOString(),
      };
      const newLog: ActivityLog = {
        id: makeLocalId('act'),
        couple_id: couple.id,
        actor_id: currentMember.id,
        actor_name: currentMember.display_name,
        actor_cat: currentMember.cat_avatar,
        action: 'goal_added',
        tx_amount: input.target_amount,
        tx_type: 'income',
        message: msg,
        created_at: new Date().toISOString(),
      };
      commitDemo({ goals: [newGoal, ...goals], activities: [newLog, ...activities] });
      pushToast({ title: '¡Alcancía creada!', subtitle: input.title, cat: currentMember.cat_avatar, tone: 'mint' });
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase || !authUserId) return;

    const { error } = await supabase.from('savings_goals').insert({
      couple_id: couple.id,
      title: input.title,
      emoji: input.emoji,
      target_amount: input.target_amount,
      current_amount: input.current_amount,
      color: input.color,
      created_by: authUserId,
    });
    if (error) {
      handleV2Error(error, 'No se pudo crear la meta');
      return;
    }

    await supabase.from('activity_logs').insert({
      couple_id: couple.id,
      actor_id: authUserId,
      actor_name: currentMember.display_name,
      actor_cat: currentMember.cat_avatar,
      action: 'goal_added',
      tx_amount: input.target_amount,
      tx_type: 'income',
      message: msg,
    });

    pushToast({ title: '¡Alcancía creada!', subtitle: input.title, cat: currentMember.cat_avatar, tone: 'mint' });
    await loadSupabaseWorkspace(authUserId);
  };

  const handleContributeGoal = async (goal: SavingsGoal, deltaAmount: number) => {
    if (!couple || !currentMember) return;
    const nextAmount = Math.max(0, Math.round((goal.current_amount + deltaAmount) * 100) / 100);
    const verb = deltaAmount >= 0 ? 'abonó a' : 'retiró de';
    const msg = `${currentMember.display_name} ${verb} la alcancía ${goal.emoji} "${goal.title}"`;

    if (isDemoMode) {
      const nextGoals = goals.map((g) =>
        g.id === goal.id ? { ...g, current_amount: nextAmount, updated_at: new Date().toISOString() } : g
      );
      const newLog: ActivityLog = {
        id: makeLocalId('act'),
        couple_id: couple.id,
        actor_id: currentMember.id,
        actor_name: currentMember.display_name,
        actor_cat: currentMember.cat_avatar,
        action: 'goal_funded',
        tx_type: deltaAmount >= 0 ? 'income' : 'expense',
        tx_amount: Math.abs(deltaAmount),
        message: msg,
        created_at: new Date().toISOString(),
      };
      commitDemo({ goals: nextGoals, activities: [newLog, ...activities] });
      if (deltaAmount > 0) {
        setJarCelebration({
          amount: deltaAmount,
          goalTitle: goal.title,
          goalEmoji: goal.emoji,
          currencyCode: couple.currency_code,
        });
      } else {
        pushToast({
          title: 'Retiro registrado',
          subtitle: `${goal.emoji} ${goal.title} · ${formatMoney(Math.abs(deltaAmount), couple.currency_code)}`,
          cat: currentMember.cat_avatar,
          tone: 'yellow',
        });
      }
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase || !authUserId) return;

    const { error } = await supabase
      .from('savings_goals')
      .update({ current_amount: nextAmount, updated_at: new Date().toISOString() })
      .eq('id', goal.id);
    if (error) {
      handleV2Error(error, 'No se pudo actualizar la alcancía');
      return;
    }

    await supabase.from('activity_logs').insert({
      couple_id: couple.id,
      actor_id: authUserId,
      actor_name: currentMember.display_name,
      actor_cat: currentMember.cat_avatar,
      action: 'goal_funded',
      tx_type: deltaAmount >= 0 ? 'income' : 'expense',
      tx_amount: Math.abs(deltaAmount),
      message: msg,
    });

    if (deltaAmount > 0) {
      setJarCelebration({
        amount: deltaAmount,
        goalTitle: goal.title,
        goalEmoji: goal.emoji,
        currencyCode: couple.currency_code,
      });
    } else {
      pushToast({
        title: 'Retiro registrado',
        subtitle: `${goal.emoji} ${goal.title} · ${formatMoney(Math.abs(deltaAmount), couple.currency_code)}`,
        cat: currentMember.cat_avatar,
        tone: 'yellow',
      });
    }

    await loadSupabaseWorkspace(authUserId);
  };

  // Month-End Surplus Transfer to Savings Jar + Paw-Coin Jar Animation
  const handleConfirmMonthEndTransfer = async (params: {
    goalId: string | null;
    newGoalTitle?: string;
    amount: number;
    deductFromMonth: boolean;
    monthKey: string;
  }) => {
    if (!couple || !currentMember) return;
    const { goalId, newGoalTitle, amount, deductFromMonth, monthKey } = params;

    const existingGoal = goalId ? goals.find((g) => g.id === goalId) ?? null : null;
    const targetTitle = existingGoal ? existingGoal.title : (newGoalTitle || 'Ahorros del mes');
    const targetEmoji = existingGoal ? existingGoal.emoji : '🐷';

    // Date to record the deduction movement if enabled
    const today = todayISO();
    const [y, m] = monthKey.split('-').map(Number);
    const lastDay = y && m ? new Date(y, m, 0).getDate() : 28;
    const occurredAt = today.startsWith(monthKey)
      ? today
      : `${monthKey}-${String(lastDay).padStart(2, '0')}`;

    const logMessage = `${currentMember.display_name} transfirió saldo de ${formatMonthLabel(
      monthKey
    )} a ahorros: ${targetEmoji} "${targetTitle}"`;

    if (isDemoMode) {
      let nextGoals: SavingsGoal[];
      if (existingGoal) {
        nextGoals = goals.map((g) =>
          g.id === existingGoal.id
            ? {
                ...g,
                current_amount: Math.round((g.current_amount + amount) * 100) / 100,
                updated_at: new Date().toISOString(),
              }
            : g
        );
      } else {
        const createdGoal: SavingsGoal = {
          id: makeLocalId('goal'),
          couple_id: couple.id,
          title: targetTitle,
          emoji: targetEmoji,
          target_amount: amount,
          current_amount: amount,
          color: '#18C59B',
          created_by: currentMember.id,
          created_at: new Date().toISOString(),
        };
        nextGoals = [createdGoal, ...goals];
      }

      const nextTransactions = deductFromMonth
        ? [
            {
              id: makeLocalId('tx'),
              couple_id: couple.id,
              created_by: currentMember.id,
              created_by_name: currentMember.display_name,
              created_by_cat: currentMember.cat_avatar,
              type: 'expense' as const,
              amount,
              title: `Ahorro fin de mes → ${targetTitle}`,
              category: 'ahorro_gasto',
              notes: `Saldo transferido de ${formatMonthLabel(monthKey)}`,
              occurred_at: occurredAt,
              created_at: new Date().toISOString(),
            },
            ...transactions,
          ]
        : transactions;

      const newLog: ActivityLog = {
        id: makeLocalId('act'),
        couple_id: couple.id,
        actor_id: currentMember.id,
        actor_name: currentMember.display_name,
        actor_cat: currentMember.cat_avatar,
        action: 'goal_funded',
        tx_type: 'income',
        tx_amount: amount,
        message: logMessage,
        created_at: new Date().toISOString(),
      };

      commitDemo({
        goals: nextGoals,
        transactions: nextTransactions,
        activities: [newLog, ...activities],
      });

      setJarCelebration({
        amount,
        goalTitle: targetTitle,
        goalEmoji: targetEmoji,
        currencyCode: couple.currency_code,
      });
      return;
    }

    // Real Supabase mode
    const supabase = getSupabaseClient();
    if (!supabase || !authUserId) return;

    if (existingGoal) {
      const nextAmount = Math.round((existingGoal.current_amount + amount) * 100) / 100;
      const { error } = await supabase
        .from('savings_goals')
        .update({ current_amount: nextAmount, updated_at: new Date().toISOString() })
        .eq('id', existingGoal.id);
      if (error) {
        handleV2Error(error, 'No se pudo transferir a la alcancía');
        throw new Error(error.message);
      }
    } else {
      const { error } = await supabase.from('savings_goals').insert({
        couple_id: couple.id,
        title: targetTitle,
        emoji: targetEmoji,
        target_amount: amount,
        current_amount: amount,
        color: '#18C59B',
        created_by: authUserId,
      });
      if (error) {
        handleV2Error(error, 'No se pudo crear la alcancía');
        throw new Error(error.message);
      }
    }

    if (deductFromMonth) {
      await supabase.from('transactions').insert({
        couple_id: couple.id,
        created_by: authUserId,
        created_by_name: currentMember.display_name,
        created_by_cat: currentMember.cat_avatar,
        type: 'expense',
        amount,
        title: `Ahorro fin de mes → ${targetTitle}`,
        category: 'ahorro_gasto',
        notes: `Saldo transferido de ${formatMonthLabel(monthKey)}`,
        occurred_at: occurredAt,
      });
    }

    await supabase.from('activity_logs').insert({
      couple_id: couple.id,
      actor_id: authUserId,
      actor_name: currentMember.display_name,
      actor_cat: currentMember.cat_avatar,
      action: 'goal_funded',
      tx_type: 'income',
      tx_amount: amount,
      message: logMessage,
    });

    setJarCelebration({
      amount,
      goalTitle: targetTitle,
      goalEmoji: targetEmoji,
      currencyCode: couple.currency_code,
    });

    await loadSupabaseWorkspace(authUserId);
  };

  const handleDeleteGoal = async (goal: SavingsGoal) => {
    if (!couple || !currentMember) return;
    const msg = `${currentMember.display_name} eliminó la alcancía ${goal.emoji} "${goal.title}"`;

    if (isDemoMode) {
      const newLog: ActivityLog = {
        id: makeLocalId('act'),
        couple_id: couple.id,
        actor_id: currentMember.id,
        actor_name: currentMember.display_name,
        actor_cat: currentMember.cat_avatar,
        action: 'goal_deleted',
        message: msg,
        created_at: new Date().toISOString(),
      };
      commitDemo({
        goals: goals.filter((g) => g.id !== goal.id),
        activities: [newLog, ...activities],
      });
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase || !authUserId) return;

    const { error } = await supabase.from('savings_goals').delete().eq('id', goal.id);
    if (error) {
      handleV2Error(error, 'No se pudo eliminar la meta');
      return;
    }

    await supabase.from('activity_logs').insert({
      couple_id: couple.id,
      actor_id: authUserId,
      actor_name: currentMember.display_name,
      actor_cat: currentMember.cat_avatar,
      action: 'goal_deleted',
      message: msg,
    });
    await loadSupabaseWorkspace(authUserId);
  };

  // ============================================================================
  // POINT 4: Category Budgets with Reactive Cat
  // ============================================================================
  const handleSaveBudget = async (category: string, monthlyLimit: number) => {
    if (!couple || !currentMember) return;
    const cat = getCategoryOption(category);
    const msg = `${currentMember.display_name} fijó tope mensual para ${cat.emoji} ${cat.label}`;

    if (isDemoMode) {
      const exists = budgets.find((b) => b.category === category);
      const nextBudgets = exists
        ? budgets.map((b) => (b.category === category ? { ...b, monthly_limit: monthlyLimit } : b))
        : [
            ...budgets,
            {
              id: makeLocalId('bud'),
              couple_id: couple.id,
              category,
              monthly_limit: monthlyLimit,
              updated_by: currentMember.id,
            },
          ];
      const newLog: ActivityLog = {
        id: makeLocalId('act'),
        couple_id: couple.id,
        actor_id: currentMember.id,
        actor_name: currentMember.display_name,
        actor_cat: currentMember.cat_avatar,
        action: 'budget_set',
        tx_amount: monthlyLimit,
        tx_type: 'expense',
        message: msg,
        created_at: new Date().toISOString(),
      };
      commitDemo({ budgets: nextBudgets, activities: [newLog, ...activities] });
      pushToast({
        title: 'Presupuesto actualizado',
        subtitle: `${cat.emoji} ${cat.label}: ${formatMoney(monthlyLimit, couple.currency_code)}/mes`,
        cat: currentMember.cat_avatar,
        tone: 'yellow',
      });
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase || !authUserId) return;

    const { error } = await supabase.from('category_budgets').upsert(
      {
        couple_id: couple.id,
        category,
        monthly_limit: monthlyLimit,
        updated_by: authUserId,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'couple_id,category' }
    );
    if (error) {
      handleV2Error(error, 'No se pudo guardar el presupuesto');
      return;
    }

    await supabase.from('activity_logs').insert({
      couple_id: couple.id,
      actor_id: authUserId,
      actor_name: currentMember.display_name,
      actor_cat: currentMember.cat_avatar,
      action: 'budget_set',
      tx_amount: monthlyLimit,
      tx_type: 'expense',
      message: msg,
    });

    pushToast({
      title: 'Presupuesto actualizado',
      subtitle: `${cat.emoji} ${cat.label}: ${formatMoney(monthlyLimit, couple.currency_code)}/mes`,
      cat: currentMember.cat_avatar,
      tone: 'yellow',
    });

    await loadSupabaseWorkspace(authUserId);
  };

  const handleDeleteBudget = async (budget: CategoryBudget) => {
    if (!couple || !currentMember) return;
    if (isDemoMode) {
      commitDemo({ budgets: budgets.filter((b) => b.id !== budget.id) });
      return;
    }
    const supabase = getSupabaseClient();
    if (!supabase || !authUserId) return;
    const { error } = await supabase.from('category_budgets').delete().eq('id', budget.id);
    if (error) {
      handleV2Error(error, 'No se pudo eliminar el presupuesto');
      return;
    }
    await loadSupabaseWorkspace(authUserId);
  };

  // ============================================================================
  // POINT 5: Recurring Fixed Bills
  // ============================================================================
  const handleCreateFixedBill = async (input: {
    title: string;
    amount: number;
    category: string;
    due_day: number;
  }) => {
    if (!couple || !currentMember) return;

    if (isDemoMode) {
      const newBill: RecurringExpense = {
        id: makeLocalId('rec'),
        couple_id: couple.id,
        ...input,
        last_paid_month: null,
        created_by: currentMember.id,
        created_at: new Date().toISOString(),
      };
      commitDemo({ recurringExpenses: [...recurringExpenses, newBill] });
      pushToast({
        title: 'Gasto fijo guardado',
        subtitle: `${input.title} · día ${input.due_day}`,
        cat: currentMember.cat_avatar,
        tone: 'mint',
      });
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase || !authUserId) return;

    const { error } = await supabase.from('recurring_expenses').insert({
      couple_id: couple.id,
      title: input.title,
      amount: input.amount,
      category: input.category,
      due_day: input.due_day,
      created_by: authUserId,
    });
    if (error) {
      handleV2Error(error, 'No se pudo guardar el gasto fijo');
      return;
    }

    pushToast({
      title: 'Gasto fijo guardado',
      subtitle: `${input.title} · día ${input.due_day}`,
      cat: currentMember.cat_avatar,
      tone: 'mint',
    });
    await loadSupabaseWorkspace(authUserId);
  };

  const handlePayFixedBill = async (bill: RecurringExpense, monthKey: string) => {
    if (!couple || !currentMember) return;
    const today = todayISO();
    // Use today's date if paying current month, otherwise clamp due_day to that month
    const [y, m] = monthKey.split('-').map(Number);
    const maxDay = y && m ? new Date(y, m, 0).getDate() : 28;
    const safeDay = String(Math.min(bill.due_day, maxDay)).padStart(2, '0');
    const occurredAt = today.startsWith(monthKey) ? today : `${monthKey}-${safeDay}`;
    const msg = `${currentMember.display_name} pagó el gasto fijo: ${bill.title}`;

    if (isDemoMode) {
      const newTx: Transaction = {
        id: makeLocalId('tx'),
        couple_id: couple.id,
        created_by: currentMember.id,
        created_by_name: currentMember.display_name,
        created_by_cat: currentMember.cat_avatar,
        type: 'expense',
        amount: bill.amount,
        title: bill.title,
        category: bill.category,
        notes: `Gasto fijo (${formatMonthLabel(monthKey)})`,
        occurred_at: occurredAt,
        created_at: new Date().toISOString(),
      };
      const nextBills = recurringExpenses.map((b) =>
        b.id === bill.id ? { ...b, last_paid_month: monthKey } : b
      );
      const newLog: ActivityLog = {
        id: makeLocalId('act'),
        couple_id: couple.id,
        actor_id: currentMember.id,
        actor_name: currentMember.display_name,
        actor_cat: currentMember.cat_avatar,
        action: 'fixed_paid',
        tx_type: 'expense',
        tx_title: bill.title,
        tx_amount: bill.amount,
        tx_category: bill.category,
        message: msg,
        created_at: new Date().toISOString(),
      };
      commitDemo({
        transactions: [newTx, ...transactions],
        recurringExpenses: nextBills,
        activities: [newLog, ...activities],
      });
      pushToast({
        title: '¡Pago fijo registrado!',
        subtitle: `${bill.title} · ${formatMoney(bill.amount, couple.currency_code)}`,
        cat: currentMember.cat_avatar,
        tone: 'mint',
      });
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase || !authUserId) return;

    const { error: txErr } = await supabase.from('transactions').insert({
      couple_id: couple.id,
      created_by: authUserId,
      created_by_name: currentMember.display_name,
      created_by_cat: currentMember.cat_avatar,
      type: 'expense',
      amount: bill.amount,
      title: bill.title,
      category: bill.category,
      notes: `Gasto fijo (${formatMonthLabel(monthKey)})`,
      occurred_at: occurredAt,
    });
    if (txErr) {
      pushToast({ title: 'No se pudo registrar el pago', subtitle: txErr.message, tone: 'coral' });
      return;
    }

    await Promise.all([
      supabase.from('recurring_expenses').update({ last_paid_month: monthKey }).eq('id', bill.id),
      supabase.from('activity_logs').insert({
        couple_id: couple.id,
        actor_id: authUserId,
        actor_name: currentMember.display_name,
        actor_cat: currentMember.cat_avatar,
        action: 'fixed_paid',
        tx_type: 'expense',
        tx_title: bill.title,
        tx_amount: bill.amount,
        tx_category: bill.category,
        message: msg,
      }),
    ]);

    pushToast({
      title: '¡Pago fijo registrado!',
      subtitle: `${bill.title} · ${formatMoney(bill.amount, couple.currency_code)}`,
      cat: currentMember.cat_avatar,
      tone: 'mint',
    });

    await loadSupabaseWorkspace(authUserId);
  };

  const handleDeleteFixedBill = async (bill: RecurringExpense) => {
    if (!couple || !currentMember) return;
    if (isDemoMode) {
      commitDemo({ recurringExpenses: recurringExpenses.filter((b) => b.id !== bill.id) });
      return;
    }
    const supabase = getSupabaseClient();
    if (!supabase || !authUserId) return;
    const { error } = await supabase.from('recurring_expenses').delete().eq('id', bill.id);
    if (error) {
      handleV2Error(error, 'No se pudo eliminar el gasto fijo');
      return;
    }
    await loadSupabaseWorkspace(authUserId);
  };

  // ============================================================================
  // Settings & Sign out
  // ============================================================================
  const handleSaveSettings = async (updates: {
    coupleName: string;
    currencyCode: CurrencyCode;
    displayName: string;
    catAvatar: CatAvatarId;
  }) => {
    if (!couple || !currentMember) return;
    const catInfo = getCatOption(updates.catAvatar);
    const currencyChanged = couple.currency_code !== updates.currencyCode;

    if (isDemoMode) {
      const nextCouple: CoupleSpace = {
        ...couple,
        name: updates.coupleName,
        currency_code: updates.currencyCode,
      };
      const nextMembers = members.map((m) =>
        m.id === currentMember.id
          ? {
              ...m,
              display_name: updates.displayName,
              cat_avatar: updates.catAvatar,
              accent_color: catInfo.accent,
            }
          : m
      );
      const nextTxs = transactions.map((t) =>
        t.created_by === currentMember.id
          ? { ...t, created_by_name: updates.displayName, created_by_cat: updates.catAvatar }
          : t
      );
      const nextActs = currencyChanged
        ? [
            {
              id: makeLocalId('act'),
              couple_id: couple.id,
              actor_id: currentMember.id,
              actor_name: updates.displayName,
              actor_cat: updates.catAvatar,
              action: 'updated_currency' as const,
              message: `${updates.displayName} cambió la moneda compartida a ${updates.currencyCode}`,
              created_at: new Date().toISOString(),
            },
            ...activities,
          ]
        : activities;

      commitDemo({
        couple: nextCouple,
        members: nextMembers,
        transactions: nextTxs,
        activities: nextActs,
      });
      pushToast({
        title: '¡Ajustes guardados!',
        subtitle: `${updates.coupleName} (${updates.currencyCode})`,
        cat: updates.catAvatar,
        tone: 'mint',
      });
      return;
    }

    const supabase = getSupabaseClient();
    if (!supabase || !authUserId) return;

    const [coupleErr, profErr] = await Promise.all([
      supabase
        .from('couples')
        .update({ name: updates.coupleName, currency_code: updates.currencyCode })
        .eq('id', couple.id),
      supabase
        .from('profiles')
        .update({
          display_name: updates.displayName,
          cat_avatar: updates.catAvatar,
          accent_color: catInfo.accent,
          updated_at: new Date().toISOString(),
        })
        .eq('id', authUserId),
    ]);

    if (coupleErr.error) throw new Error(coupleErr.error.message);
    if (profErr.error) throw new Error(profErr.error.message);

    if (
      updates.displayName !== currentMember.display_name ||
      updates.catAvatar !== currentMember.cat_avatar
    ) {
      await supabase
        .from('transactions')
        .update({
          created_by_name: updates.displayName,
          created_by_cat: updates.catAvatar,
        })
        .eq('couple_id', couple.id)
        .eq('created_by', authUserId);
    }

    if (currencyChanged) {
      await supabase.from('activity_logs').insert({
        couple_id: couple.id,
        actor_id: authUserId,
        actor_name: updates.displayName,
        actor_cat: updates.catAvatar,
        action: 'updated_currency',
        message: `${updates.displayName} cambió la moneda compartida a ${updates.currencyCode}`,
      });
    }

    pushToast({
      title: '¡Ajustes guardados!',
      subtitle: `${updates.coupleName} (${updates.currencyCode})`,
      cat: updates.catAvatar,
      tone: 'mint',
    });

    await loadSupabaseWorkspace(authUserId);
  };

  const handleSignOut = async () => {
    if (isDemoMode) {
      clearDemoState();
      setIsDemoMode(false);
      setCouple(null);
      setMembers([]);
      setTransactions([]);
      setActivities([]);
      setGoals([]);
      setBudgets([]);
      setRecurringExpenses([]);
      setReactions([]);
      return;
    }
    const supabase = getSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const res = await installPrompt.userChoice;
    if (res.outcome === 'accepted') {
      setInstallPrompt(null);
    }
  };

  // ============================================================================
  // Derived Period & Summary Calculations (Points 1 & 2)
  // ============================================================================
  const periodLabel = periodMode === 'all' ? 'Todo el historial' : formatMonthLabel(selectedMonth);

  const monthlyTransactions = useMemo(() => {
    return transactions.filter((tx) => tx.occurred_at.slice(0, 7) === selectedMonth);
  }, [transactions, selectedMonth]);

  const periodTransactions = useMemo(() => {
    if (periodMode === 'all') return transactions;
    return monthlyTransactions;
  }, [periodMode, transactions, monthlyTransactions]);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of periodTransactions) {
      if (tx.type === 'income') income += tx.amount;
      else expense += tx.amount;
    }
    return {
      income,
      expense,
      balance: income - expense,
    };
  }, [periodTransactions]);

  // Point 2: Per-partner spending for the selected month/period (NO settlement/debt math!)
  const partnerStats = useMemo(() => {
    const map: Record<string, { income: number; expense: number; count: number; expPct: number }> = {};
    for (const m of members) {
      map[m.id] = { income: 0, expense: 0, count: 0, expPct: 0 };
    }
    for (const tx of periodTransactions) {
      if (!map[tx.created_by]) {
        map[tx.created_by] = { income: 0, expense: 0, count: 0, expPct: 0 };
      }
      map[tx.created_by].count += 1;
      if (tx.type === 'income') map[tx.created_by].income += tx.amount;
      else map[tx.created_by].expense += tx.amount;
    }
    const totalExp = totals.expense;
    for (const id of Object.keys(map)) {
      map[id].expPct = totalExp > 0 ? Math.round((map[id].expense / totalExp) * 100) : 0;
    }
    return map;
  }, [members, periodTransactions, totals.expense]);

  const topCategories = useMemo(() => {
    const sums: Record<string, number> = {};
    for (const tx of periodTransactions) {
      if (tx.type !== 'expense') continue;
      sums[tx.category] = (sums[tx.category] ?? 0) + tx.amount;
    }
    const entries = Object.entries(sums)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
    const totalExp = totals.expense || 1;
    return entries.map(([catId, amount]) => ({
      cat: getCategoryOption(catId),
      amount,
      pct: Math.min(100, Math.round((amount / totalExp) * 100)),
    }));
  }, [periodTransactions, totals.expense]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return periodTransactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (personFilter !== 'all' && tx.created_by !== personFilter) return false;
      if (q) {
        const catLabel = getCategoryOption(tx.category).label.toLowerCase();
        const hay = `${tx.title} ${tx.notes ?? ''} ${tx.created_by_name} ${catLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [periodTransactions, typeFilter, personFilter, searchQuery]);

  // Index reactions by transaction_id for O(1) lookup
  const reactionsByTx = useMemo(() => {
    const map: Record<string, TransactionReaction[]> = {};
    for (const r of reactions) {
      if (!map[r.transaction_id]) map[r.transaction_id] = [];
      map[r.transaction_id].push(r);
    }
    return map;
  }, [reactions]);

  // Budget alerts count (for tab badge)
  const budgetAlertCount = useMemo(() => {
    if (budgets.length === 0) return 0;
    const spent: Record<string, number> = {};
    for (const tx of monthlyTransactions) {
      if (tx.type === 'expense') spent[tx.category] = (spent[tx.category] ?? 0) + tx.amount;
    }
    return budgets.filter((b) => (spent[b.category] ?? 0) / b.monthly_limit >= 0.8).length;
  }, [budgets, monthlyTransactions]);

  const pendingBillsCount = useMemo(() => {
    return recurringExpenses.filter((b) => b.last_paid_month !== selectedMonth).length;
  }, [recurringExpenses, selectedMonth]);

  // Monthly surplus (Ingresos - Gastos) for the selected month
  const monthlySurplus = useMemo(() => {
    let inc = 0;
    let exp = 0;
    for (const tx of monthlyTransactions) {
      if (tx.type === 'income') inc += tx.amount;
      else exp += tx.amount;
    }
    return Math.round((inc - exp) * 100) / 100;
  }, [monthlyTransactions]);

  const currentMonth = currentMonthKey();
  const isEndOfCurrentMonth = selectedMonth === currentMonth && daysLeftInCurrentMonth() <= 5;
  const isCompletedPastMonth = selectedMonth < currentMonth;
  const showEndOfMonthAlert =
    monthlySurplus > 0 &&
    (isEndOfCurrentMonth || isCompletedPastMonth) &&
    !dismissedTransferMonths[selectedMonth];

  // Loading state
  if (booting) {
    return (
      <main
        className="onboarding-shell"
        style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}
      >
        <CatAvatar catId="naranja" size={88} mood="love" />
        <h1 style={{ fontSize: '1.8rem' }}>Despertando a las mascotas...</h1>
      </main>
    );
  }

  // Onboarding / Auth / Couple Linking screen
  if (!couple || !currentMember) {
    return (
      <>
        <AuthOnboarding
          key={authUserId ?? 'anon'}
          authenticatedUserId={authUserId}
          authenticatedEmail={authEmail}
          initialInviteCode={initialInviteCode}
          onSupabaseSpaceReady={async () => {
            if (authUserId) await loadSupabaseWorkspace(authUserId, true);
          }}
          onStartDemo={handleStartDemo}
          onSignOut={authUserId ? handleSignOut : undefined}
        />
        {toasts.length > 0 && (
          <div className="toast-stack" aria-live="polite">
            {toasts.map((t) => (
              <div key={t.id} className={`toast-card toast-${t.tone}`}>
                <CatAvatar catId={t.cat ?? 'naranja'} size={38} mood="wink" />
                <div style={{ minWidth: 0 }}>
                  <div className="toast-title">{t.title}</div>
                  {t.subtitle && <div className="toast-sub">{t.subtitle}</div>}
                </div>
              </div>
            ))}
          </div>
        )}
      </>
    );
  }

  const currencyOpt = getCurrencyOption(couple.currency_code);
  const partner1 = members[0];
  const partner2 = members[1];
  const p1Exp = partner1 ? partnerStats[partner1.id]?.expense ?? 0 : 0;
  const p2Exp = partner2 ? partnerStats[partner2.id]?.expense ?? 0 : 0;
  const p1Pct = partner1 ? partnerStats[partner1.id]?.expPct ?? 0 : 0;
  const p2Pct = partner2 ? partnerStats[partner2.id]?.expPct ?? 0 : 0;

  return (
    <div className="app-shell">
      {/* Top Bar */}
      <header className="topbar">
        <div className="topbar-left">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/icon-cat.jpg" alt="TUKI-TUKI" className="topbar-logo" />
          <div className="topbar-meta">
            <h1 className="topbar-couple-name">{couple.name}</h1>
            <div className="live-status">
              <span className="live-dot" />
              {isDemoMode
                ? 'Sincronizado en vivo (Demo)'
                : members.length >= 2
                  ? 'Enlazados en tiempo real'
                  : 'Esperando a tu pareja'}
            </div>
          </div>
        </div>

        <div className="topbar-actions">
          {isDemoMode && members.length >= 2 && (
            <button
              type="button"
              className="demo-switcher-btn"
              onClick={handleSwitchDemoPartner}
              title="Cambiar entre los dos perfiles para probar cómo ve cada uno lo que añade o quita el otro"
            >
              <CatAvatar catId={currentMember.cat_avatar} size={28} />
              <span>Soy {currentMember.display_name}</span>
              <Repeat size={14} />
              <span className="demo-tag">Cambiar</span>
            </button>
          )}

          {installPrompt && (
            <button type="button" className="btn btn-mint btn-sm" onClick={handleInstallPwa}>
              <Download size={15} />
              Instalar
            </button>
          )}

          <button
            type="button"
            className="btn btn-yellow btn-sm"
            onClick={() => setShowInviteModal(true)}
          >
            <Link2 size={16} />
            Código: {couple.invite_code}
          </button>

          <button
            type="button"
            className="btn btn-white btn-icon"
            style={{ width: 38, height: 38 }}
            onClick={() => setShowAppearanceModal(true)}
            aria-label="Cambiar fondo"
            title="Cambiar fondo o subir foto de galería"
          >
            <Palette size={18} />
          </button>

          <button
            type="button"
            className="btn btn-white btn-icon"
            style={{ width: 38, height: 38 }}
            onClick={() => setShowSettingsModal(true)}
            aria-label="Ajustes"
            title="Ajustes del nidito"
          >
            <Settings size={18} />
          </button>
        </div>
      </header>

      {/* POINT 1: Month Selector + "Todo" View Bar */}
      <nav className="period-bar" aria-label="Selector de mes">
        <div className="month-stepper">
          <button
            type="button"
            className="btn btn-white btn-icon month-arrow-btn"
            aria-label="Mes anterior"
            onClick={() => {
              setPeriodMode('month');
              setSelectedMonth((prev) => shiftMonthKey(prev, -1));
            }}
          >
            <ChevronLeft size={18} />
          </button>

          <button
            type="button"
            className={`month-label-btn ${periodMode === 'month' ? 'active' : ''}`}
            title="Toca para volver al mes actual"
            onClick={() => {
              if (periodMode === 'all') {
                setPeriodMode('month');
              } else {
                setSelectedMonth(currentMonthKey());
              }
            }}
          >
            <Calendar size={16} />
            <span>{formatMonthLabel(selectedMonth)}</span>
          </button>

          <button
            type="button"
            className="btn btn-white btn-icon month-arrow-btn"
            aria-label="Mes siguiente"
            onClick={() => {
              setPeriodMode('month');
              setSelectedMonth((prev) => shiftMonthKey(prev, 1));
            }}
          >
            <ChevronRight size={18} />
          </button>
        </div>

        <button
          type="button"
          className={`chip ${periodMode === 'all' ? 'active-yellow' : ''}`}
          onClick={() => setPeriodMode((m) => (m === 'all' ? 'month' : 'all'))}
        >
          {periodMode === 'all' ? '✨ Viendo todo el historial' : '📚 Ver todo'}
        </button>
      </nav>

      {/* Automatic Month-End Surplus Notice Banner */}
      {showEndOfMonthAlert && (
        <div className="cartoon-card month-end-banner">
          <div className="month-end-banner-left">
            <span style={{ fontSize: '2rem', lineHeight: 1 }}>🪙🐷</span>
            <div>
              <div className="month-end-title">
                {isCompletedPastMonth
                  ? `¡Les quedó saldo libre en ${formatMonthLabel(selectedMonth)}!`
                  : `¡Fin de mes con saldo positivo en ${formatMonthLabel(selectedMonth)}!`}
              </div>
              <div className="month-end-desc">
                Tienen{' '}
                <strong>{formatMoney(monthlySurplus, couple.currency_code)}</strong> disponibles
                (ingresos − gastos). ¿Quieren pasar un monto parcial o total a su tarro de ahorros?
              </div>
            </div>
          </div>

          <div className="month-end-actions">
            <button
              type="button"
              className="btn btn-mint btn-sm"
              onClick={() => setShowTransferModal(true)}
            >
              <Coins size={16} />
              Pasar a ahorros
            </button>
            <button
              type="button"
              className="btn btn-white btn-sm"
              onClick={() =>
                setDismissedTransferMonths((prev) => ({ ...prev, [selectedMonth]: true }))
              }
            >
              Más tarde
            </button>
          </div>
        </div>
      )}

      {/* Hero Balance + Couple Monthly Spend Card (Point 2) */}
      <section className="balance-section">
        <div className="balance-card">
          <div className="cat-ears-crown" aria-hidden="true">
            <div className="cat-ear" />
            <div className="cat-ear cat-ear-right" />
          </div>

          <div className="balance-top">
            <div>
              <div className="balance-label">🐾 Balance · {periodLabel}</div>
              <div className="balance-value">
                {formatMoney(totals.balance, couple.currency_code)}
              </div>
              <div className="balance-motto-row">
                <div className="balance-motto">🐱 «Gatos y gastos, todo bajo control.»</div>
                {monthlySurplus > 0 && (
                  <button
                    type="button"
                    className="btn btn-yellow btn-sm"
                    onClick={() => setShowTransferModal(true)}
                    title="Transferir saldo parcial o total del mes a sus alcancías de ahorro"
                  >
                    <PiggyBank size={15} />
                    Pasar saldo a ahorros
                  </button>
                )}
              </div>
            </div>
            <span className="currency-badge">
              {currencyOpt.flag} {currencyOpt.code}
            </span>
          </div>

          <div className="summary-tiles">
            <div className="summary-tile">
              <div className="tile-icon tile-icon-income">
                <TrendingUp size={22} />
              </div>
              <div>
                <div className="tile-caption">Ingresos</div>
                <div className="tile-amount" style={{ color: 'var(--mint-deep)' }}>
                  +{formatMoney(totals.income, couple.currency_code)}
                </div>
              </div>
            </div>

            <div className="summary-tile">
              <div className="tile-icon tile-icon-expense">
                <TrendingDown size={22} />
              </div>
              <div>
                <div className="tile-caption">Gastos</div>
                <div className="tile-amount" style={{ color: 'var(--pink-deep)' }}>
                  -{formatMoney(totals.expense, couple.currency_code)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* POINT 2: Couple Monthly Spend Breakdown (NO debt / NO settlement) */}
        <aside className="cartoon-card couple-hub-card">
          <div className="hub-header">
            <div>
              <h2 className="hub-title">💖 Gasto de cada gatito</h2>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--ink-soft)' }}>
                {periodLabel}
              </div>
            </div>
            <button
              type="button"
              className="btn btn-pink btn-sm"
              onClick={() => {
                setEditingTx(null);
                setShowTxModal(true);
              }}
            >
              <Plus size={16} /> Añadir
            </button>
          </div>

          <div className="partners-versus">
            {partner1 && (
              <div className={`partner-mini-card ${partner1.id === currentMember.id ? 'is-me' : ''}`}>
                <CatAvatar
                  catId={partner1.cat_avatar}
                  size={52}
                  mood={partner1.id === currentMember.id ? 'love' : 'happy'}
                />
                <div className="partner-name">
                  {partner1.display_name}
                  {partner1.id === currentMember.id && (
                    <span style={{ fontSize: '0.7rem', color: 'var(--pink-deep)' }}>(Tú)</span>
                  )}
                </div>
                <div className="partner-spend-val">
                  {formatMoney(p1Exp, couple.currency_code)}
                </div>
                <div className="partner-stat">
                  {totals.expense > 0 ? `${p1Pct}% del gasto` : 'Sin gastos'}
                </div>
              </div>
            )}

            <div className="heart-link-badge" title="Cuenta enlazada">
              <Heart size={18} fill="#FFFFFF" color="#FFFFFF" />
            </div>

            {partner2 ? (
              <div className={`partner-mini-card ${partner2.id === currentMember.id ? 'is-me' : ''}`}>
                <CatAvatar
                  catId={partner2.cat_avatar}
                  size={52}
                  mood={partner2.id === currentMember.id ? 'love' : 'wink'}
                />
                <div className="partner-name">
                  {partner2.display_name}
                  {partner2.id === currentMember.id && (
                    <span style={{ fontSize: '0.7rem', color: 'var(--pink-deep)' }}>(Tú)</span>
                  )}
                </div>
                <div className="partner-spend-val">
                  {formatMoney(p2Exp, couple.currency_code)}
                </div>
                <div className="partner-stat">
                  {totals.expense > 0 ? `${p2Pct}% del gasto` : 'Sin gastos'}
                </div>
              </div>
            ) : (
              <button
                type="button"
                className="waiting-partner-slot"
                onClick={() => setShowInviteModal(true)}
              >
                <Sparkles size={22} color="#FF5C8A" />
                <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.9rem' }}>
                  Invitar pareja
                </span>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-soft)' }}>
                  Código {couple.invite_code}
                </span>
              </button>
            )}
          </div>

          {/* Two-tone proportion bar of who spent what this month (informational only) */}
          {partner1 && partner2 && totals.expense > 0 && (
            <div className="split-meter-wrap">
              <div className="split-meter-track" title="Proporción del gasto del periodo">
                <div
                  className="split-meter-left"
                  style={{
                    width: `${p1Pct}%`,
                    backgroundColor: getCatOption(partner1.cat_avatar).accent,
                  }}
                />
                <div
                  className="split-meter-right"
                  style={{
                    width: `${Math.max(0, 100 - p1Pct)}%`,
                    backgroundColor: getCatOption(partner2.cat_avatar).accent,
                  }}
                />
              </div>
              <div className="split-meter-labels">
                <span>
                  {partner1.display_name}: {p1Pct}%
                </span>
                <span>
                  {partner2.display_name}: {p2Pct}%
                </span>
              </div>
            </div>
          )}

          {topCategories.length > 0 && (
            <div className="category-strip">
              {topCategories.map(({ cat, amount, pct }) => (
                <div key={cat.id} className="cat-bar-row">
                  <div className="cat-bar-head">
                    <span>
                      {cat.emoji} {cat.label}
                    </span>
                    <span>
                      {formatMoney(amount, couple.currency_code)} ({pct}%)
                    </span>
                  </div>
                  <div className="cat-bar-track">
                    <div
                      className="cat-bar-fill"
                      style={{ width: `${Math.max(8, pct)}%`, backgroundColor: cat.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>
      </section>

      {/* Main Feature Navigation Tabs */}
      <nav className="main-section-tabs" aria-label="Secciones de la aplicación">
        <button
          type="button"
          className={`section-tab-btn ${mainTab === 'transactions' ? 'active' : ''}`}
          onClick={() => setMainTab('transactions')}
        >
          <Receipt size={17} />
          <span>Movimientos</span>
          <span className="tab-mini-count">{periodTransactions.length}</span>
        </button>

        <button
          type="button"
          className={`section-tab-btn ${mainTab === 'goals' ? 'active' : ''}`}
          onClick={() => setMainTab('goals')}
        >
          <PiggyBank size={17} />
          <span>Metas y Fijos</span>
          {pendingBillsCount > 0 && (
            <span className="tab-mini-count tab-mini-alert">{pendingBillsCount}</span>
          )}
        </button>

        <button
          type="button"
          className={`section-tab-btn ${mainTab === 'budgets' ? 'active' : ''}`}
          onClick={() => setMainTab('budgets')}
        >
          <ShieldAlert size={17} />
          <span>Presupuestos</span>
          {budgetAlertCount > 0 && (
            <span className="tab-mini-count tab-mini-alert">!</span>
          )}
        </button>

        <button
          type="button"
          className={`section-tab-btn ${mainTab === 'analytics' ? 'active' : ''}`}
          onClick={() => setMainTab('analytics')}
        >
          <PieChart size={17} />
          <span>Gráficas y Excel</span>
        </button>
      </nav>

      {/* Friendly banner if Supabase v2 SQL upgrade hasn't been executed yet */}
      {!isDemoMode && needsV2Upgrade && mainTab !== 'analytics' && (
        <div className="notice-box notice-info">
          <strong>✨ Actualización lista en Supabase:</strong> para guardar{' '}
          <strong>Alcancías, Presupuestos, Gastos Fijos y Reacciones</strong> en la nube, ejecuta
          el archivo <code>supabase/upgrade_v2.sql</code> en el SQL Editor de tu Supabase (no borra
          ninguno de tus datos actuales).
        </div>
      )}

      {/* TAB 1: Movimientos + Huellitas en vivo (+ Reacciones rápidas Point 6) */}
      {mainTab === 'transactions' && (
        <>
          <div className="mobile-view-tabs">
            <button
              type="button"
              className={`mode-tab ${mobileTxSubTab === 'transactions' ? 'active' : ''}`}
              onClick={() => setMobileTxSubTab('transactions')}
            >
              🧾 Movimientos ({periodTransactions.length})
            </button>
            <button
              type="button"
              className={`mode-tab ${mobileTxSubTab === 'activity' ? 'active' : ''}`}
              onClick={() => setMobileTxSubTab('activity')}
            >
              🐾 Huellitas ({activities.length})
            </button>
          </div>

          <section className="workspace-grid">
            {/* Transactions Panel */}
            <div
              className={`cartoon-card panel-card ${
                mobileTxSubTab !== 'transactions' ? 'mobile-hidden' : ''
              }`}
            >
              <div className="panel-header">
                <div className="panel-title-wrap">
                  <Receipt size={22} color="#FF5C8A" />
                  <h2 className="panel-title">Movimientos · {periodLabel}</h2>
                  <span className="count-pill">{filteredTransactions.length}</span>
                </div>
              </div>

              <div className="filters-bar">
                <div className="search-row">
                  <div className="search-wrap">
                    <Search size={17} className="search-icon" />
                    <input
                      type="text"
                      className="input search-input"
                      placeholder="Buscar gasto, categoría o persona..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                </div>

                <div className="filter-chips">
                  <button
                    type="button"
                    className={`chip ${typeFilter === 'all' ? 'active-yellow' : ''}`}
                    onClick={() => setTypeFilter('all')}
                  >
                    Todos
                  </button>
                  <button
                    type="button"
                    className={`chip ${typeFilter === 'expense' ? 'active' : ''}`}
                    onClick={() => setTypeFilter('expense')}
                  >
                    Gastos
                  </button>
                  <button
                    type="button"
                    className={`chip ${typeFilter === 'income' ? 'active-mint' : ''}`}
                    onClick={() => setTypeFilter('income')}
                  >
                    Ingresos
                  </button>

                  {members.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      className={`chip ${personFilter === m.id ? 'active-yellow' : ''}`}
                      onClick={() => setPersonFilter(personFilter === m.id ? 'all' : m.id)}
                    >
                      <CatAvatar catId={m.cat_avatar} size={18} />
                      {m.display_name}
                    </button>
                  ))}
                </div>
              </div>

              {filteredTransactions.length === 0 ? (
                <div className="empty-state">
                  <CatAvatar catId={currentMember.cat_avatar} size={64} mood="wink" />
                  <h3>¡No hay movimientos en {periodLabel}!</h3>
                  <p>
                    Añade un ingreso o gasto compartido o cambia de mes arriba para ver otro
                    periodo.
                  </p>
                  <button
                    type="button"
                    className="btn btn-pink btn-sm"
                    onClick={() => {
                      setEditingTx(null);
                      setShowTxModal(true);
                    }}
                  >
                    <Plus size={16} /> Añadir movimiento
                  </button>
                </div>
              ) : (
                <div className="tx-list">
                  {filteredTransactions.map((tx) => {
                    const cat = getCategoryOption(tx.category);
                    const isConfirming = confirmDeleteId === tx.id;
                    const txReacts = reactionsByTx[tx.id] ?? [];

                    return (
                      <article key={tx.id} className="tx-item tx-item-stacked">
                        <div className="tx-item-main">
                          <div className="tx-left">
                            <div className="tx-cat-badge" style={{ backgroundColor: cat.bg }}>
                              {cat.emoji}
                            </div>

                            <div className="tx-info">
                              <div className="tx-title">{tx.title}</div>
                              <div className="tx-meta">
                                <span className="author-tag">
                                  <CatAvatar catId={tx.created_by_cat} size={18} />
                                  {tx.created_by_name}
                                </span>
                                <span>{cat.label}</span>
                                <span>• {formatShortDate(tx.occurred_at)}</span>
                              </div>
                              {tx.notes && <div className="tx-notes">“{tx.notes}”</div>}
                            </div>
                          </div>

                          <div className="tx-right">
                            <div
                              className={`tx-amount ${
                                tx.type === 'income' ? 'tx-amount-income' : 'tx-amount-expense'
                              }`}
                            >
                              {tx.type === 'income' ? '+' : '-'}
                              {formatMoney(tx.amount, couple.currency_code)}
                            </div>

                            {isConfirming ? (
                              <div className="tx-actions">
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm"
                                  style={{ padding: '4px 10px', fontSize: '0.78rem' }}
                                  onClick={() => handleDeleteTransaction(tx)}
                                >
                                  <Check size={14} /> Quitar
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-white btn-sm"
                                  style={{ padding: '4px 8px', fontSize: '0.78rem' }}
                                  onClick={() => setConfirmDeleteId(null)}
                                  aria-label="Cancelar"
                                >
                                  <X size={14} />
                                </button>
                              </div>
                            ) : (
                              <div className="tx-actions">
                                <button
                                  type="button"
                                  className="tx-action-btn"
                                  title="Editar movimiento"
                                  onClick={() => {
                                    setEditingTx(tx);
                                    setShowTxModal(true);
                                  }}
                                >
                                  <Pencil size={14} />
                                </button>
                                <button
                                  type="button"
                                  className="tx-action-btn delete"
                                  title="Quitar movimiento"
                                  onClick={() => setConfirmDeleteId(tx.id)}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* POINT 6: Quick Reactions Row */}
                        <div className="tx-reactions-row">
                          {REACTION_EMOJIS.map((emoji) => {
                            const matching = txReacts.filter((r) => r.emoji === emoji);
                            const mine = matching.some((r) => r.user_id === currentMember.id);
                            const who = matching.map((r) => r.user_name).join(', ');
                            return (
                              <button
                                key={emoji}
                                type="button"
                                className={`reaction-pill ${mine ? 'mine' : ''} ${
                                  matching.length > 0 ? 'has-count' : ''
                                }`}
                                title={
                                  matching.length > 0
                                    ? `${emoji} ${who}`
                                    : `Reaccionar con ${emoji}`
                                }
                                onClick={() => handleToggleReaction(tx, emoji)}
                              >
                                <span>{emoji}</span>
                                {matching.length > 0 && (
                                  <span className="reaction-count">{matching.length}</span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Live Activity Feed (Huellitas en vivo) */}
            <aside
              className={`cartoon-card panel-card ${
                mobileTxSubTab !== 'activity' ? 'mobile-hidden' : ''
              }`}
            >
              <div className="panel-header">
                <div className="panel-title-wrap">
                  <Activity size={22} color="#18C59B" />
                  <h2 className="panel-title">Huellitas en vivo</h2>
                </div>
                <span className="count-pill">Tiempo real</span>
              </div>

              <p className="panel-subtitle" style={{ marginTop: '-8px' }}>
                Aquí ambos ven al instante todo lo que se{' '}
                <strong>añade, edita, quita o reacciona</strong>.
              </p>

              {activities.length === 0 ? (
                <div className="empty-state">
                  <CatAvatar catId="calico" size={56} />
                  <p>Aún no hay huellitas registradas.</p>
                </div>
              ) : (
                <div className="activity-list">
                  {activities.map((act) => {
                    const actionLabels: Record<string, string> = {
                      added: 'Añadió',
                      deleted: 'Eliminó',
                      updated: 'Editó',
                      joined: 'Enlazado',
                      created_space: 'Nidito',
                      updated_currency: 'Moneda',
                      goal_added: 'Alcancía',
                      goal_funded: 'Ahorro',
                      goal_deleted: 'Quitó meta',
                      budget_set: 'Tope',
                      fixed_paid: 'Fijo pagado',
                      reacted: 'Reacción',
                    };
                    const toneClass =
                      act.action === 'deleted' || act.action === 'goal_deleted'
                        ? 'act-deleted'
                        : act.action === 'added' ||
                            act.action === 'goal_added' ||
                            act.action === 'goal_funded' ||
                            act.action === 'fixed_paid'
                          ? 'act-added'
                          : act.action === 'updated' || act.action === 'budget_set'
                            ? 'act-updated'
                            : 'act-joined';

                    return (
                      <div key={act.id} className={`activity-item ${toneClass}`}>
                        <CatAvatar catId={act.actor_cat} size={36} />
                        <div className="activity-body">
                          <div className="activity-headline">{act.message}</div>
                          <div className="activity-sub">
                            <span className="action-badge">
                              {actionLabels[act.action] ?? 'Cambio'}
                            </span>
                            {act.tx_amount != null && (
                              <strong style={{ color: 'var(--ink)' }}>
                                {act.tx_type === 'income' ? '+' : '-'}
                                {formatMoney(act.tx_amount, couple.currency_code)}
                              </strong>
                            )}
                            <span>{formatRelativeTime(act.created_at)}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </aside>
          </section>
        </>
      )}

      {/* TAB 2: Metas de Ahorro (Point 3) + Gastos Fijos del Mes (Point 5) */}
      {mainTab === 'goals' && (
        <GoalsAndBillsPanel
          currencyCode={couple.currency_code}
          activeMonthKey={selectedMonth}
          monthlySurplus={monthlySurplus}
          goals={goals}
          recurringExpenses={recurringExpenses}
          onOpenMonthEndTransfer={() => setShowTransferModal(true)}
          onCreateGoal={handleCreateGoal}
          onContributeGoal={handleContributeGoal}
          onDeleteGoal={handleDeleteGoal}
          onCreateFixedBill={handleCreateFixedBill}
          onPayFixedBill={handlePayFixedBill}
          onDeleteFixedBill={handleDeleteFixedBill}
        />
      )}

      {/* TAB 3: Presupuestos con Mascota Reactiva (Point 4) */}
      {mainTab === 'budgets' && (
        <BudgetsPanel
          currencyCode={couple.currency_code}
          periodLabel={periodLabel}
          activeMonthKey={selectedMonth}
          isAllTime={periodMode === 'all'}
          budgets={budgets}
          monthlyTransactions={monthlyTransactions}
          mascotCat={currentMember.cat_avatar}
          onSaveBudget={handleSaveBudget}
          onDeleteBudget={handleDeleteBudget}
        />
      )}

      {/* TAB 4: Gráficas Visuales + Exportar Excel/CSV (Point 7) */}
      {mainTab === 'analytics' && (
        <AnalyticsPanel
          coupleName={couple.name}
          currencyCode={couple.currency_code}
          periodLabel={periodLabel}
          activeMonthKey={selectedMonth}
          isAllTime={periodMode === 'all'}
          periodTransactions={periodTransactions}
          allTransactions={transactions}
        />
      )}

      {/* Floating Add Button */}
      <button
        type="button"
        className="btn btn-pink fab-add"
        onClick={() => {
          setEditingTx(null);
          setShowTxModal(true);
        }}
      >
        <Plus size={20} />
        Añadir movimiento
      </button>

      {/* Modals */}
      {showTxModal && (
        <TransactionModal
          currencyCode={couple.currency_code}
          initialTx={editingTx}
          onClose={() => {
            setShowTxModal(false);
            setEditingTx(null);
          }}
          onSubmit={handleSaveTransaction}
        />
      )}

      {showInviteModal && (
        <InviteModal
          couple={couple}
          members={members}
          isDemoMode={isDemoMode}
          onClose={() => setShowInviteModal(false)}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          couple={couple}
          currentMember={currentMember}
          isDemoMode={isDemoMode}
          onClose={() => setShowSettingsModal(false)}
          onOpenAppearance={() => setShowAppearanceModal(true)}
          onSave={handleSaveSettings}
          onSignOut={handleSignOut}
        />
      )}

      {showAppearanceModal && (
        <AppearanceModal
          preference={bgPref}
          onChange={handleBackgroundChange}
          onClose={() => setShowAppearanceModal(false)}
        />
      )}

      {showTransferModal && monthlySurplus > 0 && (
        <MonthEndTransferModal
          monthKey={selectedMonth}
          availableSurplus={monthlySurplus}
          currencyCode={couple.currency_code}
          goals={goals}
          onClose={() => setShowTransferModal(false)}
          onConfirmTransfer={handleConfirmMonthEndTransfer}
        />
      )}

      {/* Paw-Stamped Coins Falling into Savings Jar Animation */}
      {jarCelebration && (
        <CoinJarAnimationOverlay
          celebration={jarCelebration}
          onDone={() => setJarCelebration(null)}
        />
      )}

      {/* Live Toast Notifications */}
      {toasts.length > 0 && (
        <div className="toast-stack" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className={`toast-card toast-${t.tone}`}>
              <CatAvatar catId={t.cat ?? 'naranja'} size={38} mood="wink" />
              <div style={{ minWidth: 0 }}>
                <div className="toast-title">{t.title}</div>
                {t.subtitle && <div className="toast-sub">{t.subtitle}</div>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
