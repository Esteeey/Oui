-- Toolbox : schéma de la base en ligne (Supabase).
-- À exécuter une fois dans Supabase → SQL Editor → New query → Run.

create sequence if not exists toolbox_records_seq;

create table if not exists public.toolbox_records (
  user_id    uuid    not null default auth.uid() references auth.users on delete cascade,
  store      text    not null,               -- ex. « toolbox:work-hours:entries »
  id         text    not null,               -- ex. « 2026-12-01 » (une journée), « _ » pour un réglage
  data       jsonb,                          -- contenu de l'élément
  deleted    boolean not null default false, -- suppression (gardée pour la propager aux autres appareils)
  updated_at bigint  not null,               -- date de la modification sur l'appareil (ms)
  server_seq bigint  not null default nextval('toolbox_records_seq'),
  primary key (user_id, store, id)
);

create index if not exists toolbox_records_user_seq on public.toolbox_records (user_id, server_seq);

-- Chaque écriture reçoit un nouveau numéro d'ordre : les autres appareils récupèrent tout ce qui a changé depuis leur dernier passage.
-- Une version plus ancienne n'écrase jamais une plus récente.
create or replace function public.toolbox_records_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.updated_at < old.updated_at then
    return old;
  end if;
  new.server_seq := nextval('public.toolbox_records_seq');
  return new;
end $$;

drop trigger if exists toolbox_records_touch on public.toolbox_records;
create trigger toolbox_records_touch before insert or update on public.toolbox_records
  for each row execute function public.toolbox_records_touch();

-- Sécurité : chacun ne voit et ne modifie que ses propres données.
alter table public.toolbox_records enable row level security;

drop policy if exists "toolbox own rows" on public.toolbox_records;
create policy "toolbox own rows" on public.toolbox_records
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
