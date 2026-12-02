-- Lilla akademin (fas 3): familjer och lektioner per art.
--
-- Familjen hämtas från Wikidata (CC0), inte från AI, och sparas på arten med
-- källa, så att den kan visas och kontrolleras. Lektionen per art (ursprung och
-- historia, jord och läge) är ett AI-utkast som skrivs en gång och delas, märkt
-- tills det granskats. Bara serverfunktionerna skriver; alla inloggade läser.

alter table public.plant_facts
  add column if not exists family_sv text,
  add column if not exists wikidata_id text,
  add column if not exists family_source text check (family_source in ('wikidata', 'manual')),
  add column if not exists family_checked_at timestamptz;

create table if not exists public.species_lessons (
  key text primary key references public.plant_facts (key) on update cascade on delete cascade,
  origin text,
  history text,
  soil text,
  status text not null default 'ai_draft' check (status in ('ai_draft', 'reviewed')),
  model text,
  needs_review boolean not null default false,
  review_note text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists species_lessons_touch on public.species_lessons;
create trigger species_lessons_touch before update on public.species_lessons
  for each row execute function public.touch_review_fields();

alter table public.species_lessons enable row level security;

drop policy if exists "inloggade läser lektioner" on public.species_lessons;
create policy "inloggade läser lektioner" on public.species_lessons
  for select to authenticated using (true);
