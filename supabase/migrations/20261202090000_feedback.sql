-- Synpunkter från testare och användare (Profil → Tyck till om Groh!).
-- Användaren kan bara skicka in, inte läsa (inte ens sina egna). Linnéa läser
-- i Table Editor. Raderas med kontot.

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  message text not null check (char_length(message) between 1 and 4000),
  page text check (char_length(page) <= 60),
  created_at timestamptz not null default now()
);

alter table public.feedback enable row level security;

drop policy if exists "skicka egna synpunkter" on public.feedback;
create policy "skicka egna synpunkter" on public.feedback
  for insert to authenticated
  with check (auth.uid() = user_id);
