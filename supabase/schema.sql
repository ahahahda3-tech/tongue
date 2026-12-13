-- Tongue · схема лидерборда для Supabase.
-- Выполни целиком в Supabase → SQL Editor. Скрипт идемпотентный (можно запускать повторно).
-- Если у тебя уже есть таблицы/представления leaderboard_* — сначала сравни колонки с leaderboard.js.

create table if not exists public.daily_stats (
  user_id     uuid not null references auth.users(id) on delete cascade,
  day         date not null,
  words_count integer not null default 0 check (words_count between 0 and 5000),
  name        text not null check (char_length(name) between 1 and 40),
  updated_at  timestamptz not null default now(),
  primary key (user_id, day)
);

-- RLS: каждый видит и пишет только СВОИ строки. Чужие данные доступны лишь через представления ниже.
alter table public.daily_stats enable row level security;

drop policy if exists "own select" on public.daily_stats;
drop policy if exists "own insert" on public.daily_stats;
drop policy if exists "own update" on public.daily_stats;
create policy "own select" on public.daily_stats for select to authenticated using (auth.uid() = user_id);
create policy "own insert" on public.daily_stats for insert to authenticated with check (auth.uid() = user_id);
create policy "own update" on public.daily_stats for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Публичные агрегаты. Представления работают с правами владельца, поэтому обходят RLS таблицы —
-- и именно поэтому они отдают только имя и суммы (без email и без построчных данных).
-- «Сегодня» и «неделя» считаются по UTC.
create or replace view public.leaderboard_today as
  select user_id, max(name) as name, sum(words_count)::int as words_count
  from public.daily_stats
  where day = (now() at time zone 'utc')::date and words_count > 0
  group by user_id
  order by words_count desc
  limit 50;

create or replace view public.leaderboard_week as
  select user_id, max(name) as name,
         sum(words_count)::int as total_words,
         count(*) filter (where words_count > 0)::int as active_days
  from public.daily_stats
  where day > (now() at time zone 'utc')::date - 7 and words_count > 0
  group by user_id
  order by total_words desc
  limit 50;

create or replace view public.leaderboard_alltime as
  select user_id, max(name) as name,
         sum(words_count)::int as total_words,
         count(*) filter (where words_count > 0)::int as total_days,
         max(words_count)::int as best_day
  from public.daily_stats
  where words_count > 0
  group by user_id
  order by total_words desc
  limit 50;

revoke all on public.leaderboard_today, public.leaderboard_week, public.leaderboard_alltime from anon;
grant select on public.leaderboard_today, public.leaderboard_week, public.leaderboard_alltime to authenticated;
