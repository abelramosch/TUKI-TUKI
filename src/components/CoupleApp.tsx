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
} from 'lucide-react';
import {
  formatMoney,
  formatRelativeTime,
  formatShortDate,
  getCatOption,
  getCategoryOption,
  getCurrencyOption,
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
  CatAvatarId,
  CoupleMember,
  CoupleSpace,
  CurrencyCode,
  ToastNotice,
  Transaction,
} from '@/lib/types';
import { AuthOnboarding } from './AuthOnboarding';
import { CatAvatar } from './CatAvatar';
import { InviteModal } from './InviteModal';
import { SettingsModal } from './SettingsModal';
import { TransactionModal, type TransactionFormValues } from './TransactionModal';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function makeLocalId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function CoupleApp() {
  const [booting, setBooting] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [initialInviteCode, setInitialInviteCode] = useState('');

  // Supabase Auth session state
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [authEmail, setAuthEmail] = useState<string | null>(null);

  // Shared domain state
  const [couple, setCouple] = useState<CoupleSpace | null>(null);
  const [members, setMembers] = useState<CoupleMember[]>([]);
  const [activeMemberId, setActiveMemberId] = useState<string>('');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [activities, setActivities] = useState<ActivityLog[]>([]);

  // UI state
  const [mobileTab, setMobileTab] = useState<'transactions' | 'activity'>('transactions');
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income'>('all');
  const [personFilter, setPersonFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Modals
  const [showTxModal, setShowTxModal] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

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

  // Load Supabase couple workspace for logged-in user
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
        if (throwOnError) {
          throw new Error(
            'El espacio se creó pero no pudimos leer tu membresía. Vuelve a ejecutar supabase/schema.sql en Supabase.'
          );
        }
        return;
      }

      const coupleId = membershipRows[0].couple_id as string;

      const [coupleRes, membersRes, txRes, actRes] = await Promise.all([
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
          .limit(60),
      ]);

      if (coupleRes.error || membersRes.error) {
        const msg = coupleRes.error?.message || membersRes.error?.message || 'Error al cargar el espacio.';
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

          // IMPORTANT: Keep onAuthStateChange strictly synchronous!
          // Awaiting Supabase queries inside onAuthStateChange deadlocks GoTrue's internal auth lock.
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
            }
          });

          return () => {
            listener.subscription.unsubscribe();
          };
        }
      }

      // Check if user already created a demo space in localStorage
      const savedDemo = loadDemoState();
      if (savedDemo && mounted) {
        setIsDemoMode(true);
        setCouple(savedDemo.couple);
        setMembers(savedDemo.members);
        setActiveMemberId(savedDemo.activeMemberId);
        setTransactions(savedDemo.transactions);
        setActivities(savedDemo.activities);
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

  // Load workspace whenever the authenticated user changes (safely outside GoTrue auth lock)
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

  // Supabase Realtime subscriptions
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
          loadSupabaseWorkspace(authUserId);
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
            // Also refresh workspace so deletes/edits/joins always sync even if replica identity wasn't set
            loadSupabaseWorkspace(authUserId);

            const tone =
              log.action === 'deleted'
                ? 'coral'
                : log.tx_type === 'income'
                  ? 'mint'
                  : log.action === 'updated'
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
          loadSupabaseWorkspace(authUserId);
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'profiles' },
        () => {
          loadSupabaseWorkspace(authUserId);
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'couples', filter: `id=eq.${coupleId}` },
        (payload) => {
          setCouple(payload.new as CoupleSpace);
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
    (next: {
      couple?: CoupleSpace;
      members?: CoupleMember[];
      activeMemberId?: string;
      transactions?: Transaction[];
      activities?: ActivityLog[];
    }) => {
      const nextState: DemoState = {
        couple: next.couple ?? (couple as CoupleSpace),
        members: next.members ?? members,
        activeMemberId: next.activeMemberId ?? activeMemberId,
        transactions: next.transactions ?? transactions,
        activities: next.activities ?? activities,
      };
      setCouple(nextState.couple);
      setMembers(nextState.members);
      setActiveMemberId(nextState.activeMemberId);
      setTransactions(nextState.transactions);
      setActivities(nextState.activities);
      saveDemoState(nextState, true);
    },
    [couple, members, activeMemberId, transactions, activities]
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

  // Add or Edit Transaction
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

    // Real Supabase Mode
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

  // Delete Transaction (always leaves an explicit audit trail in activity_logs!)
  const handleDeleteTransaction = async (tx: Transaction) => {
    if (!couple || !currentMember) return;
    setConfirmDeleteId(null);

    const actionWord = tx.type === 'income' ? 'ingreso' : 'gasto';
    const message = `${currentMember.display_name} eliminó el ${actionWord}: ${tx.title}`;

    if (isDemoMode) {
      const nextTxs = transactions.filter((t) => t.id !== tx.id);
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
      commitDemo({ transactions: nextTxs, activities: [newLog, ...activities] });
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
      pushToast({
        title: 'No se pudo eliminar',
        subtitle: error.message,
        tone: 'coral',
      });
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

  // Save Couple & Profile Settings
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

    // Keep user's display name and cat avatar synced on their existing transactions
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

  // Sign out or reset demo
  const handleSignOut = async () => {
    if (isDemoMode) {
      clearDemoState();
      setIsDemoMode(false);
      setCouple(null);
      setMembers([]);
      setTransactions([]);
      setActivities([]);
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

  // Computed financial summaries
  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of transactions) {
      if (tx.type === 'income') income += tx.amount;
      else expense += tx.amount;
    }
    return {
      income,
      expense,
      balance: income - expense,
    };
  }, [transactions]);

  const partnerStats = useMemo(() => {
    const map: Record<string, { income: number; expense: number; count: number }> = {};
    for (const m of members) {
      map[m.id] = { income: 0, expense: 0, count: 0 };
    }
    for (const tx of transactions) {
      if (!map[tx.created_by]) {
        map[tx.created_by] = { income: 0, expense: 0, count: 0 };
      }
      map[tx.created_by].count += 1;
      if (tx.type === 'income') map[tx.created_by].income += tx.amount;
      else map[tx.created_by].expense += tx.amount;
    }
    return map;
  }, [members, transactions]);

  const topCategories = useMemo(() => {
    const sums: Record<string, number> = {};
    for (const tx of transactions) {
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
  }, [transactions, totals.expense]);

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (personFilter !== 'all' && tx.created_by !== personFilter) return false;
      if (q) {
        const catLabel = getCategoryOption(tx.category).label.toLowerCase();
        const hay = `${tx.title} ${tx.notes ?? ''} ${tx.created_by_name} ${catLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [transactions, typeFilter, personFilter, searchQuery]);

  // Loading state
  if (booting) {
    return (
      <main
        className="onboarding-shell"
        style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}
      >
        <CatAvatar catId="naranja" size={88} mood="love" />
        <h1 style={{ fontSize: '1.8rem' }}>Despertando a los gatitos...</h1>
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
              title="Cambiar entre los dos gatitos para probar cómo ve cada uno lo que añade o quita el otro"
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
            onClick={() => setShowSettingsModal(true)}
            aria-label="Ajustes"
          >
            <Settings size={18} />
          </button>
        </div>
      </header>

      {/* Hero Balance + Couple Hub */}
      <section className="balance-section">
        <div className="balance-card">
          {/* Adorable cartoon cat ears */}
          <div className="cat-ears-crown" aria-hidden="true">
            <div className="cat-ear" />
            <div className="cat-ear cat-ear-right" />
          </div>

          <div className="balance-top">
            <div>
              <div className="balance-label">🐾 Balance compartido</div>
              <div className="balance-value">
                {formatMoney(totals.balance, couple.currency_code)}
              </div>
              <div className="balance-motto">🐱 «Gatos y gastos, todo bajo control.»</div>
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

        {/* Couple Hub & Top Categories */}
        <aside className="cartoon-card couple-hub-card">
          <div className="hub-header">
            <h2 className="hub-title">💖 Los dos gatitos</h2>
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
                  size={54}
                  mood={partner1.id === currentMember.id ? 'love' : 'happy'}
                />
                <div className="partner-name">
                  {partner1.display_name}
                  {partner1.id === currentMember.id && (
                    <span style={{ fontSize: '0.7rem', color: 'var(--pink-deep)' }}>(Tú)</span>
                  )}
                </div>
                <div className="partner-stat">
                  Gasto: {formatMoney(partnerStats[partner1.id]?.expense ?? 0, couple.currency_code)}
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
                  size={54}
                  mood={partner2.id === currentMember.id ? 'love' : 'wink'}
                />
                <div className="partner-name">
                  {partner2.display_name}
                  {partner2.id === currentMember.id && (
                    <span style={{ fontSize: '0.7rem', color: 'var(--pink-deep)' }}>(Tú)</span>
                  )}
                </div>
                <div className="partner-stat">
                  Gasto: {formatMoney(partnerStats[partner2.id]?.expense ?? 0, couple.currency_code)}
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

      {/* Mobile Tabs (Movimientos vs Huellitas en vivo) */}
      <div className="mobile-view-tabs">
        <button
          type="button"
          className={`mode-tab ${mobileTab === 'transactions' ? 'active' : ''}`}
          onClick={() => setMobileTab('transactions')}
        >
          🧾 Movimientos ({transactions.length})
        </button>
        <button
          type="button"
          className={`mode-tab ${mobileTab === 'activity' ? 'active' : ''}`}
          onClick={() => setMobileTab('activity')}
        >
          🐾 Huellitas ({activities.length})
        </button>
      </div>

      {/* Main Workspace: Transactions + Live Activity Feed */}
      <section className="workspace-grid">
        {/* Transactions Panel */}
        <div
          className={`cartoon-card panel-card ${mobileTab !== 'transactions' ? 'mobile-hidden' : ''}`}
        >
          <div className="panel-header">
            <div className="panel-title-wrap">
              <Receipt size={22} color="#FF5C8A" />
              <h2 className="panel-title">Movimientos compartidos</h2>
              <span className="count-pill">{filteredTransactions.length}</span>
            </div>
          </div>

          {/* Search & Filters */}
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

          {/* Transactions list */}
          {filteredTransactions.length === 0 ? (
            <div className="empty-state">
              <CatAvatar catId={currentMember.cat_avatar} size={64} mood="wink" />
              <h3>¡Todavía no hay movimientos aquí!</h3>
              <p>
                Añade el primer ingreso o gasto compartido y tu pareja lo verá aparecer al instante.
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
                return (
                  <article key={tx.id} className="tx-item">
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
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Live Activity Feed (Huellitas en vivo) */}
        <aside
          className={`cartoon-card panel-card ${mobileTab !== 'activity' ? 'mobile-hidden' : ''}`}
        >
          <div className="panel-header">
            <div className="panel-title-wrap">
              <Activity size={22} color="#18C59B" />
              <h2 className="panel-title">Huellitas en vivo</h2>
            </div>
            <span className="count-pill">Tiempo real</span>
          </div>

          <p style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--ink-soft)', marginTop: '-8px' }}>
            Aquí ambos ven al instante todo lo que se <strong>añade, edita o quita</strong>.
          </p>

          {activities.length === 0 ? (
            <div className="empty-state">
              <CatAvatar catId="calico" size={56} />
              <p>Aún no hay huellitas registradas.</p>
            </div>
          ) : (
            <div className="activity-list">
              {activities.map((act) => {
                const actionLabel =
                  act.action === 'added'
                    ? 'Añadió'
                    : act.action === 'deleted'
                      ? 'Eliminó'
                      : act.action === 'updated'
                        ? 'Editó'
                        : act.action === 'joined'
                          ? 'Enlazado'
                          : 'Nidito';
                return (
                  <div key={act.id} className={`activity-item act-${act.action}`}>
                    <CatAvatar catId={act.actor_cat} size={36} />
                    <div className="activity-body">
                      <div className="activity-headline">{act.message}</div>
                      <div className="activity-sub">
                        <span className="action-badge">{actionLabel}</span>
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
          onSave={handleSaveSettings}
          onSignOut={handleSignOut}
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
