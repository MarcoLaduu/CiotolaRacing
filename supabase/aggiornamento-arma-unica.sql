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
