-- CiotolaRacing: profili dei giocatori, monete e armi
-- Da incollare in Supabase → SQL Editor → New query → Run (si può rilanciare senza problemi)

create table if not exists public.profili (
  id uuid primary key references auth.users(id) on delete cascade,
  nome text not null default 'Pilota',
  monete integer not null default 0 check (monete >= 0),
  armi text[] not null default array['leggera'],
  pri text not null default 'leggera',
  sec text,
  arma text not null default 'leggera',
  importato boolean not null default false,
  creato timestamptz not null default now()
);

alter table public.profili enable row level security;

-- ognuno può solo LEGGERE il proprio profilo; le modifiche passano dalle funzioni qui sotto
drop policy if exists "leggo il mio profilo" on public.profili;
create policy "leggo il mio profilo" on public.profili for select using (auth.uid() = id);

-- profilo creato in automatico al primo login
create or replace function public.nuovo_profilo() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profili (id, nome)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', 'Pilota'))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created_ciotola on auth.users;
create trigger on_auth_user_created_ciotola after insert on auth.users
for each row execute function public.nuovo_profilo();

-- prezzi delle armi (gli stessi del garage)
create or replace function public.prezzo_arma(a text) returns integer
language sql immutable as $$
  select case a
    when 'leggera' then 0 when 'pesante' then 120 when 'pompa' then 40 when 'mine' then 60
    when 'chiodi' then 70 when 'molotov' then 90 when 'granate' then 150 when 'razzi' then 220
    else null end
$$;

-- il mio profilo (lo crea se manca)
create or replace function public.mio_profilo() returns public.profili
language plpgsql security definer set search_path = public as $$
declare p public.profili;
begin
  if auth.uid() is null then raise exception 'non autenticato'; end if;
  insert into profili (id) values (auth.uid()) on conflict (id) do nothing;
  select * into p from profili where id = auth.uid();
  return p;
end $$;

-- monete guadagnate in una gara (massimo 150 a gara)
create or replace function public.aggiungi_monete(n integer) returns integer
language plpgsql security definer set search_path = public as $$
declare m integer;
begin
  if auth.uid() is null then raise exception 'non autenticato'; end if;
  if n is null or n < 0 or n > 150 then raise exception 'quantità non valida'; end if;
  update profili set monete = monete + n where id = auth.uid() returning monete into m;
  return m;
end $$;

-- acquisto di un'arma (controlla prezzo e monete sul server)
create or replace function public.compra_arma(a text) returns public.profili
language plpgsql security definer set search_path = public as $$
declare p public.profili; costo integer := public.prezzo_arma(a);
begin
  if auth.uid() is null then raise exception 'non autenticato'; end if;
  if costo is null then raise exception 'arma sconosciuta'; end if;
  select * into p from profili where id = auth.uid() for update;
  if a = any(p.armi) then return p; end if;
  if p.monete < costo then raise exception 'monete insufficienti'; end if;
  update profili set
    monete = monete - costo,
    armi = array_append(armi, a),
    pri = case when a in ('leggera','pesante') then a else pri end,
    sec = case when a in ('leggera','pesante') then sec else a end
  where id = auth.uid() returning * into p;
  return p;
end $$;

-- armi equipaggiate
create or replace function public.equipaggia(p_pri text, p_sec text) returns public.profili
language plpgsql security definer set search_path = public as $$
declare p public.profili;
begin
  if auth.uid() is null then raise exception 'non autenticato'; end if;
  select * into p from profili where id = auth.uid();
  if p_pri not in ('leggera','pesante') or not (p_pri = any(p.armi)) then raise exception 'arma principale non valida'; end if;
  if p_sec is not null and (p_sec in ('leggera','pesante') or not (p_sec = any(p.armi))) then raise exception 'arma secondaria non valida'; end if;
  update profili set pri = p_pri, sec = p_sec where id = auth.uid() returning * into p;
  return p;
end $$;

-- import una tantum dei progressi fatti senza account (massimo 2000 monete)
create or replace function public.importa_locale(m integer, a text[]) returns public.profili
language plpgsql security definer set search_path = public as $$
declare p public.profili;
begin
  if auth.uid() is null then raise exception 'non autenticato'; end if;
  select * into p from profili where id = auth.uid() for update;
  if p.importato then return p; end if;
  update profili set
    monete = monete + least(greatest(coalesce(m,0),0), 2000),
    armi = (select array_agg(distinct x) from unnest(p.armi || coalesce(a, array[]::text[])) x where public.prezzo_arma(x) is not null),
    importato = true
  where id = auth.uid() returning * into p;
  return p;
end $$;

-- cambio nome mostrato in gara
create or replace function public.cambia_nome(n text) returns public.profili
language plpgsql security definer set search_path = public as $$
declare p public.profili;
begin
  if auth.uid() is null then raise exception 'non autenticato'; end if;
  if n is null or length(trim(n)) < 2 or length(trim(n)) > 20 then raise exception 'nome non valido'; end if;
  update profili set nome = trim(n) where id = auth.uid() returning * into p;
  return p;
end $$;

revoke execute on function public.mio_profilo, public.aggiungi_monete, public.compra_arma, public.equipaggia, public.importa_locale, public.cambia_nome from public, anon;
grant execute on function public.mio_profilo, public.aggiungi_monete, public.compra_arma, public.equipaggia, public.importa_locale, public.cambia_nome to authenticated;


-- CiotolaRacing: un'arma sola per giocatore (al posto di principale + secondaria)
-- Da incollare in Supabase → SQL Editor → New query → Run (si può rilanciare senza problemi)

do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='profili' and column_name='arma') then
    alter table public.profili add column arma text not null default 'leggera';
    update public.profili set arma = coalesce(sec, pri, 'leggera');
  end if;
end $$;

-- comprando un'arma la equipaggi subito
create or replace function public.compra_arma(a text) returns public.profili
language plpgsql security definer set search_path = public as $$
declare p public.profili; costo integer := public.prezzo_arma(a);
begin
  if auth.uid() is null then raise exception 'non autenticato'; end if;
  if costo is null then raise exception 'arma sconosciuta'; end if;
  select * into p from profili where id = auth.uid() for update;
  if a = any(p.armi) then return p; end if;
  if p.monete < costo then raise exception 'monete insufficienti'; end if;
  update profili set monete = monete - costo, armi = array_append(armi, a), arma = a
  where id = auth.uid() returning * into p;
  return p;
end $$;

-- scelta dell'arma con cui correre
create or replace function public.equipaggia_arma(a text) returns public.profili
language plpgsql security definer set search_path = public as $$
declare p public.profili;
begin
  if auth.uid() is null then raise exception 'non autenticato'; end if;
  select * into p from profili where id = auth.uid();
  if not (a = any(p.armi)) then raise exception 'arma non posseduta'; end if;
  update profili set arma = a where id = auth.uid() returning * into p;
  return p;
end $$;

revoke execute on function public.equipaggia_arma from public, anon;
grant execute on function public.equipaggia_arma to authenticated;
