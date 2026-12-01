-- ============================================================================
-- TUKI-TUKI · Esquema completo para Supabase (PostgreSQL + RLS + Realtime)
-- Copia y pega todo este archivo en: Supabase Dashboard -> SQL Editor -> Run
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. Perfiles de cada integrante de la pareja
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Michi',
  cat_avatar text not null default 'naranja',
  accent_color text not null default '#FF8A3D',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Espacios compartidos de pareja
create table if not exists public.couples (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Nuestras Finanzas',
  currency_code text not null default 'USD',
  invite_code text not null unique,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 3. Miembros enlazados (máximo 2 personas por espacio)
create table if not exists public.couple_members (
  couple_id uuid not null references public.couples(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'partner' check (role in ('owner', 'partner')),
  joined_at timestamptz not null default now(),
  primary key (couple_id, user_id)
);

-- 4. Movimientos financieros compartidos (ingresos y gastos)
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  created_by_name text not null,
  created_by_cat text not null default 'naranja',
  type text not null check (type in ('income', 'expense')),
  amount numeric(12, 2) not null check (amount > 0),
  title text not null,
  category text not null,
  notes text,
  occurred_at date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Historial de actividad en vivo (para ver exactamente quién añadió, editó o eliminó)
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  actor_id uuid not null references auth.users(id) on delete cascade,
  actor_name text not null,
  actor_cat text not null default 'naranja',
  action text not null check (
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
  ),
  tx_type text check (tx_type in ('income', 'expense')),
  tx_title text,
  tx_amount numeric(12, 2),
  tx_category text,
  message text not null,
  created_at timestamptz not null default now()
);

-- Índices para consultas rápidas
create index if not exists idx_couple_members_user on public.couple_members(user_id);
create index if not exists idx_transactions_couple_date on public.transactions(couple_id, occurred_at desc, created_at desc);
create index if not exists idx_activity_logs_couple_created on public.activity_logs(couple_id, created_at desc);

-- ============================================================================
-- Función auxiliar para evitar recursión en políticas RLS
-- ============================================================================
create or replace function public.is_couple_member(p_couple_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.couple_members
    where couple_id = p_couple_id
      and user_id = auth.uid()
  );
$$;

create or replace function public.shares_couple_with(p_other_user_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.couple_members cm1
    join public.couple_members cm2 on cm1.couple_id = cm2.couple_id
    where cm1.user_id = auth.uid()
      and cm2.user_id = p_other_user_id
  );
$$;

-- ============================================================================
-- Activar Row Level Security (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.couples enable row level security;
alter table public.couple_members enable row level security;
alter table public.transactions enable row level security;
alter table public.activity_logs enable row level security;

-- Políticas de profiles: ver tu propio perfil o el de tu pareja
drop policy if exists "profiles_select" on public.profiles;
create policy "profiles_select" on public.profiles
for select using (
  id = auth.uid()
  or public.shares_couple_with(id)
);

drop policy if exists "profiles_insert" on public.profiles;
create policy "profiles_insert" on public.profiles
for insert with check (id = auth.uid());

drop policy if exists "profiles_update" on public.profiles;
create policy "profiles_update" on public.profiles
for update using (id = auth.uid());

-- Políticas de couples
drop policy if exists "couples_select" on public.couples;
create policy "couples_select" on public.couples
for select using (public.is_couple_member(id));

drop policy if exists "couples_update" on public.couples;
create policy "couples_update" on public.couples
for update using (public.is_couple_member(id));

-- Políticas de couple_members
drop policy if exists "couple_members_select" on public.couple_members;
create policy "couple_members_select" on public.couple_members
for select using (public.is_couple_member(couple_id));

-- Políticas de transactions
drop policy if exists "transactions_select" on public.transactions;
create policy "transactions_select" on public.transactions
for select using (public.is_couple_member(couple_id));

drop policy if exists "transactions_insert" on public.transactions;
create policy "transactions_insert" on public.transactions
for insert with check (
  public.is_couple_member(couple_id)
  and created_by = auth.uid()
);

drop policy if exists "transactions_update" on public.transactions;
create policy "transactions_update" on public.transactions
for update using (public.is_couple_member(couple_id));

drop policy if exists "transactions_delete" on public.transactions;
create policy "transactions_delete" on public.transactions
for delete using (public.is_couple_member(couple_id));

-- Políticas de activity_logs
drop policy if exists "activity_logs_select" on public.activity_logs;
create policy "activity_logs_select" on public.activity_logs
for select using (public.is_couple_member(couple_id));

drop policy if exists "activity_logs_insert" on public.activity_logs;
create policy "activity_logs_insert" on public.activity_logs
for insert with check (
  public.is_couple_member(couple_id)
  and actor_id = auth.uid()
);

-- ============================================================================
-- RPC: Crear espacio de pareja con código de invitación único
-- ============================================================================
create or replace function public.create_couple_space(
  p_name text,
  p_currency text,
  p_display_name text,
  p_cat_avatar text default 'naranja',
  p_accent_color text default '#FF8A3D'
)
returns public.couples
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_code text;
  v_couple public.couples;
  v_chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_i int;
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión primero';
  end if;

  -- Upsert del perfil
  insert into public.profiles (id, display_name, cat_avatar, accent_color)
  values (v_uid, coalesce(nullif(trim(p_display_name), ''), 'Michi'), p_cat_avatar, p_accent_color)
  on conflict (id) do update
    set display_name = excluded.display_name,
        cat_avatar = excluded.cat_avatar,
        accent_color = excluded.accent_color,
        updated_at = now();

  -- Generar código único de 6 caracteres
  loop
    v_code := '';
    for v_i in 1..6 loop
      v_code := v_code || substr(v_chars, floor(random() * length(v_chars) + 1)::int, 1);
    end loop;
    exit when not exists (select 1 from public.couples where invite_code = v_code);
  end loop;

  insert into public.couples (name, currency_code, invite_code, created_by)
  values (
    coalesce(nullif(trim(p_name), ''), 'Nuestro Nidito'),
    coalesce(nullif(upper(trim(p_currency)), ''), 'USD'),
    v_code,
    v_uid
  )
  returning * into v_couple;

  insert into public.couple_members (couple_id, user_id, role)
  values (v_couple.id, v_uid, 'owner');

  insert into public.activity_logs (
    couple_id, actor_id, actor_name, actor_cat, action, message
  )
  values (
    v_couple.id,
    v_uid,
    coalesce(nullif(trim(p_display_name), ''), 'Michi'),
    p_cat_avatar,
    'created_space',
    coalesce(nullif(trim(p_display_name), ''), 'Michi') || ' creó el espacio compartido "' || v_couple.name || '"'
  );

  return v_couple;
end;
$$;

-- ============================================================================
-- RPC: Unirse a un espacio de pareja mediante código de invitación
-- ============================================================================
create or replace function public.join_couple_by_code(
  p_invite_code text,
  p_display_name text,
  p_cat_avatar text default 'calico',
  p_accent_color text default '#FF5C8A'
)
returns public.couples
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_couple public.couples;
  v_member_count int;
  v_already_member boolean;
  v_clean_name text := coalesce(nullif(trim(p_display_name), ''), 'Michi 2');
begin
  if v_uid is null then
    raise exception 'Debes iniciar sesión primero';
  end if;

  select * into v_couple
  from public.couples
  where invite_code = upper(trim(p_invite_code));

  if v_couple.id is null then
    raise exception 'Código de invitación no encontrado. Revisa las letras e inténtalo de nuevo.';
  end if;

  -- Upsert del perfil
  insert into public.profiles (id, display_name, cat_avatar, accent_color)
  values (v_uid, v_clean_name, p_cat_avatar, p_accent_color)
  on conflict (id) do update
    set display_name = excluded.display_name,
        cat_avatar = excluded.cat_avatar,
        accent_color = excluded.accent_color,
        updated_at = now();

  select exists (
    select 1 from public.couple_members
    where couple_id = v_couple.id and user_id = v_uid
  ) into v_already_member;

  if not v_already_member then
    select count(*) into v_member_count
    from public.couple_members
    where couple_id = v_couple.id;

    if v_member_count >= 2 then
      raise exception 'Este espacio ya tiene 2 gatitos enlazados.';
    end if;

    insert into public.couple_members (couple_id, user_id, role)
    values (v_couple.id, v_uid, 'partner');

    insert into public.activity_logs (
      couple_id, actor_id, actor_name, actor_cat, action, message
    )
    values (
      v_couple.id,
      v_uid,
      v_clean_name,
      p_cat_avatar,
      'joined',
      v_clean_name || ' se enlazó al espacio compartido con código ' || v_couple.invite_code
    );
  end if;

  return v_couple;
end;
$$;

-- ============================================================================
-- Habilitar Supabase Realtime para actualizaciones al instante
-- ============================================================================
-- REPLICA IDENTITY FULL permite que los filtros de Realtime también reciban eventos DELETE
alter table public.transactions replica identity full;
alter table public.couple_members replica identity full;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'transactions'
  ) then
    alter publication supabase_realtime add table public.transactions;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'activity_logs'
  ) then
    alter publication supabase_realtime add table public.activity_logs;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'couple_members'
  ) then
    alter publication supabase_realtime add table public.couple_members;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'couples'
  ) then
    alter publication supabase_realtime add table public.couples;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'profiles'
  ) then
    alter publication supabase_realtime add table public.profiles;
  end if;
end $$;

-- ============================================================================
-- Permisos explícitos para el rol authenticated (necesarios antes de RLS)
-- ============================================================================
grant usage on schema public to anon, authenticated;

grant select, insert, update on table public.profiles to authenticated;
grant select, update on table public.couples to authenticated;
grant select on table public.couple_members to authenticated;
grant select, insert, update, delete on table public.transactions to authenticated;
grant select, insert on table public.activity_logs to authenticated;

grant execute on function public.is_couple_member(uuid) to authenticated;
grant execute on function public.shares_couple_with(uuid) to authenticated;
grant execute on function public.create_couple_space(text, text, text, text, text) to authenticated;
grant execute on function public.join_couple_by_code(text, text, text, text) to authenticated;

-- ============================================================================
-- v2: Metas de ahorro, Presupuestos, Gastos fijos y Reacciones rápidas
-- ============================================================================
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

create table if not exists public.category_budgets (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  category text not null,
  monthly_limit numeric(12, 2) not null check (monthly_limit > 0),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (couple_id, category)
);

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

create index if not exists idx_savings_goals_couple on public.savings_goals(couple_id, created_at desc);
create index if not exists idx_category_budgets_couple on public.category_budgets(couple_id);
create index if not exists idx_recurring_expenses_couple on public.recurring_expenses(couple_id, due_day asc);
create index if not exists idx_tx_reactions_couple on public.transaction_reactions(couple_id, transaction_id);

alter table public.savings_goals enable row level security;
alter table public.category_budgets enable row level security;
alter table public.recurring_expenses enable row level security;
alter table public.transaction_reactions enable row level security;

drop policy if exists "savings_goals_select" on public.savings_goals;
create policy "savings_goals_select" on public.savings_goals for select using (public.is_couple_member(couple_id));
drop policy if exists "savings_goals_insert" on public.savings_goals;
create policy "savings_goals_insert" on public.savings_goals for insert with check (public.is_couple_member(couple_id) and created_by = auth.uid());
drop policy if exists "savings_goals_update" on public.savings_goals;
create policy "savings_goals_update" on public.savings_goals for update using (public.is_couple_member(couple_id));
drop policy if exists "savings_goals_delete" on public.savings_goals;
create policy "savings_goals_delete" on public.savings_goals for delete using (public.is_couple_member(couple_id));

drop policy if exists "category_budgets_select" on public.category_budgets;
create policy "category_budgets_select" on public.category_budgets for select using (public.is_couple_member(couple_id));
drop policy if exists "category_budgets_insert" on public.category_budgets;
create policy "category_budgets_insert" on public.category_budgets for insert with check (public.is_couple_member(couple_id));
drop policy if exists "category_budgets_update" on public.category_budgets;
create policy "category_budgets_update" on public.category_budgets for update using (public.is_couple_member(couple_id));
drop policy if exists "category_budgets_delete" on public.category_budgets;
create policy "category_budgets_delete" on public.category_budgets for delete using (public.is_couple_member(couple_id));

drop policy if exists "recurring_expenses_select" on public.recurring_expenses;
create policy "recurring_expenses_select" on public.recurring_expenses for select using (public.is_couple_member(couple_id));
drop policy if exists "recurring_expenses_insert" on public.recurring_expenses;
create policy "recurring_expenses_insert" on public.recurring_expenses for insert with check (public.is_couple_member(couple_id) and created_by = auth.uid());
drop policy if exists "recurring_expenses_update" on public.recurring_expenses;
create policy "recurring_expenses_update" on public.recurring_expenses for update using (public.is_couple_member(couple_id));
drop policy if exists "recurring_expenses_delete" on public.recurring_expenses;
create policy "recurring_expenses_delete" on public.recurring_expenses for delete using (public.is_couple_member(couple_id));

drop policy if exists "transaction_reactions_select" on public.transaction_reactions;
create policy "transaction_reactions_select" on public.transaction_reactions for select using (public.is_couple_member(couple_id));
drop policy if exists "transaction_reactions_insert" on public.transaction_reactions;
create policy "transaction_reactions_insert" on public.transaction_reactions for insert with check (public.is_couple_member(couple_id) and user_id = auth.uid());
drop policy if exists "transaction_reactions_delete" on public.transaction_reactions;
create policy "transaction_reactions_delete" on public.transaction_reactions for delete using (public.is_couple_member(couple_id) and user_id = auth.uid());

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

grant select, insert, update, delete on table public.savings_goals to authenticated;
grant select, insert, update, delete on table public.category_budgets to authenticated;
grant select, insert, update, delete on table public.recurring_expenses to authenticated;
grant select, insert, delete on table public.transaction_reactions to authenticated;

notify pgrst, 'reload schema';


