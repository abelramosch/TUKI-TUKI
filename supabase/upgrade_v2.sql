-- ============================================================================
-- TUKI-TUKI · Actualización v2 (Metas, Presupuestos, Gastos Fijos y Reacciones)
-- Seguro de ejecutar sobre tu base de datos actual: NO borra ninguno de tus datos.
-- Copia y pega todo en: Supabase Dashboard -> SQL Editor -> New query -> Run
-- ============================================================================

-- 1. Ampliar acciones permitidas en activity_logs
alter table public.activity_logs
  drop constraint if exists activity_logs_action_check;

alter table public.activity_logs
  add constraint activity_logs_action_check check (
    action in (
      'added',
      'updated',
      'deleted',
      'joined',
      'created_space',
      'updated_currency',
      'goal_added',
      'goal_funded',
      'goal_deleted',
      'budget_set',
      'fixed_paid',
      'reacted'
    )
  );

-- 2. Metas de ahorro en pareja ("Alcancías Michi")
create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  title text not null,
  emoji text not null default '🐷',
  target_amount numeric(12, 2) not null check (target_amount > 0),
  current_amount numeric(12, 2) not null default 0 check (current_amount >= 0),
  color text not null default '#FF5C8A',
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Presupuestos mensuales por categoría
create table if not exists public.category_budgets (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  category text not null,
  monthly_limit numeric(12, 2) not null check (monthly_limit > 0),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (couple_id, category)
);

-- 4. Gastos fijos del mes
create table if not exists public.recurring_expenses (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  title text not null,
  amount numeric(12, 2) not null check (amount > 0),
  category text not null default 'casa',
  due_day int not null default 1 check (due_day between 1 and 31),
  last_paid_month text,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 5. Reacciones rápidas en movimientos
create table if not exists public.transaction_reactions (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  transaction_id uuid not null references public.transactions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  user_name text not null,
  user_cat text not null default 'naranja',
  emoji text not null check (emoji in ('❤️', '🐾', '🙀', '🎉')),
  created_at timestamptz not null default now(),
  unique (transaction_id, user_id, emoji)
);

-- Índices
create index if not exists idx_savings_goals_couple on public.savings_goals(couple_id, created_at desc);
create index if not exists idx_category_budgets_couple on public.category_budgets(couple_id);
create index if not exists idx_recurring_expenses_couple on public.recurring_expenses(couple_id, due_day asc);
create index if not exists idx_tx_reactions_couple on public.transaction_reactions(couple_id, transaction_id);

-- RLS
alter table public.savings_goals enable row level security;
alter table public.category_budgets enable row level security;
alter table public.recurring_expenses enable row level security;
alter table public.transaction_reactions enable row level security;

-- Políticas de savings_goals
drop policy if exists "savings_goals_select" on public.savings_goals;
create policy "savings_goals_select" on public.savings_goals
for select using (public.is_couple_member(couple_id));

drop policy if exists "savings_goals_insert" on public.savings_goals;
create policy "savings_goals_insert" on public.savings_goals
for insert with check (public.is_couple_member(couple_id) and created_by = auth.uid());

drop policy if exists "savings_goals_update" on public.savings_goals;
create policy "savings_goals_update" on public.savings_goals
for update using (public.is_couple_member(couple_id));

drop policy if exists "savings_goals_delete" on public.savings_goals;
create policy "savings_goals_delete" on public.savings_goals
for delete using (public.is_couple_member(couple_id));

-- Políticas de category_budgets
drop policy if exists "category_budgets_select" on public.category_budgets;
create policy "category_budgets_select" on public.category_budgets
for select using (public.is_couple_member(couple_id));

drop policy if exists "category_budgets_insert" on public.category_budgets;
create policy "category_budgets_insert" on public.category_budgets
for insert with check (public.is_couple_member(couple_id));

drop policy if exists "category_budgets_update" on public.category_budgets;
create policy "category_budgets_update" on public.category_budgets
for update using (public.is_couple_member(couple_id));

drop policy if exists "category_budgets_delete" on public.category_budgets;
create policy "category_budgets_delete" on public.category_budgets
for delete using (public.is_couple_member(couple_id));

-- Políticas de recurring_expenses
drop policy if exists "recurring_expenses_select" on public.recurring_expenses;
create policy "recurring_expenses_select" on public.recurring_expenses
for select using (public.is_couple_member(couple_id));

drop policy if exists "recurring_expenses_insert" on public.recurring_expenses;
create policy "recurring_expenses_insert" on public.recurring_expenses
for insert with check (public.is_couple_member(couple_id) and created_by = auth.uid());

drop policy if exists "recurring_expenses_update" on public.recurring_expenses;
create policy "recurring_expenses_update" on public.recurring_expenses
for update using (public.is_couple_member(couple_id));

drop policy if exists "recurring_expenses_delete" on public.recurring_expenses;
create policy "recurring_expenses_delete" on public.recurring_expenses
for delete using (public.is_couple_member(couple_id));

-- Políticas de transaction_reactions
drop policy if exists "transaction_reactions_select" on public.transaction_reactions;
create policy "transaction_reactions_select" on public.transaction_reactions
for select using (public.is_couple_member(couple_id));

drop policy if exists "transaction_reactions_insert" on public.transaction_reactions;
create policy "transaction_reactions_insert" on public.transaction_reactions
for insert with check (public.is_couple_member(couple_id) and user_id = auth.uid());

drop policy if exists "transaction_reactions_delete" on public.transaction_reactions;
create policy "transaction_reactions_delete" on public.transaction_reactions
for delete using (public.is_couple_member(couple_id) and user_id = auth.uid());

-- Realtime (incluyendo eventos DELETE)
alter table public.savings_goals replica identity full;
alter table public.category_budgets replica identity full;
alter table public.recurring_expenses replica identity full;
alter table public.transaction_reactions replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'savings_goals'
  ) then
    alter publication supabase_realtime add table public.savings_goals;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'category_budgets'
  ) then
    alter publication supabase_realtime add table public.category_budgets;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'recurring_expenses'
  ) then
    alter publication supabase_realtime add table public.recurring_expenses;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'transaction_reactions'
  ) then
    alter publication supabase_realtime add table public.transaction_reactions;
  end if;
end $$;

-- Permisos explícitos para el rol authenticated
grant select, insert, update, delete on table public.savings_goals to authenticated;
grant select, insert, update, delete on table public.category_budgets to authenticated;
grant select, insert, update, delete on table public.recurring_expenses to authenticated;
grant select, insert, delete on table public.transaction_reactions to authenticated;

notify pgrst, 'reload schema';
