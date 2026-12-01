-- Pushpåminnelser (fas 2).
--
-- En rad per enhet som har slagit på påminnelser: adressen som webbläsarens
-- pushtjänst (Apple, Google eller Mozilla) gav, och nycklarna som krypterar
-- notisen. Inget annat. Om påminnelserna går dagligen eller veckovis sparas på
-- användarkontot (user_metadata.reminders), som odlingszonen.
--
-- Bara serverfunktionerna skickar notiser (med service role). Användaren kan
-- själv lägga till och ta bort sina egna enheter.

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now(),
  last_sent_at timestamptz,
  unique (user_id, endpoint)
);

alter table public.push_subscriptions enable row level security;

drop policy if exists "egna push_subscriptions" on public.push_subscriptions;
create policy "egna push_subscriptions" on public.push_subscriptions
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
