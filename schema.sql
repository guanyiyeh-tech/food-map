-- 在 Supabase 專案的 SQL Editor 貼上整段後按 Run。
create table if not exists public.places (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text default '其他',
  city text default '', district text default '', address text default '',
  dishes text default '', note text default '', source text default '',
  lat double precision, lng double precision, approx boolean default false,
  added_by text default '',
  created_at timestamptz default now()
);
create table if not exists public.marks (
  place_id uuid references public.places(id) on delete cascade,
  who text not null,
  kind text not null check (kind in ('want','been')),
  primary key (place_id, who, kind)
);
alter table public.places enable row level security;
alter table public.marks enable row level security;
-- 拿到網址的人都能看、新增、修改、刪除（朋友不用登入）
create policy "open places" on public.places for all to anon, authenticated using (true) with check (true);
create policy "open marks"  on public.marks  for all to anon, authenticated using (true) with check (true);
-- 讓大家的畫面即時更新
alter publication supabase_realtime add table public.places, public.marks;
-- 2026-12-01 新增：存推薦文的內文
alter table public.places add column if not exists source_text text default '';
