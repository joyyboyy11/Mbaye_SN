-- Ndaw Mbay — schema v3 (à exécuter APRÈS schema_v2.sql). Relançable sans erreur.

-- 0) RLS obligatoire
alter table annonces enable row level security;
alter table prix_marche enable row level security;

-- 1) Expiration des annonces (30 jours)
alter table annonces add column if not exists expire_le timestamptz not null default (now() + interval '30 days');

-- 2) Policies annonces : on repart propre
do $$
declare p record;
begin
  for p in select policyname from pg_policies where schemaname='public' and tablename='annonces' loop
    execute format('drop policy if exists %I on annonces', p.policyname);
  end loop;
end $$;

create policy "lecture annonces actives" on annonces for select using (expire_le > now());
create policy "lire ses annonces" on annonces for select to authenticated using (user_id = auth.uid());
create policy "publier si connecté" on annonces for insert to authenticated with check (user_id = auth.uid());
create policy "modifier ses annonces" on annonces for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "supprimer ses annonces" on annonces for delete to authenticated using (user_id = auth.uid());

-- 3) Contraintes (not valid = ne bloque pas les anciennes lignes, vérifie les nouvelles)
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'annonces_champs_ck') then
    alter table annonces add constraint annonces_champs_ck check (
      char_length(produit) between 2 and 60
      and char_length(zone) between 2 and 80
      and quantite_kg > 0 and quantite_kg <= 1000000
      and prix_kg > 0 and prix_kg <= 10000000
      and telephone::text ~ '^[0-9]{9,15}$'
    ) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'prix_marche_max_ck') then
    alter table prix_marche add constraint prix_marche_max_ck check (prix_kg <= 10000000) not valid;
  end if;
end $$;

-- 4) Nettoyage automatique + limites anti-abus : annonces
create or replace function annonces_avant_ecriture() returns trigger
language plpgsql set search_path = public as $$
declare d text;
begin
  new.produit := initcap(regexp_replace(btrim(new.produit), '\s+', ' ', 'g'));
  new.zone    := initcap(regexp_replace(btrim(new.zone),    '\s+', ' ', 'g'));
  d := regexp_replace(new.telephone::text, '\D', '', 'g');
  if length(d) = 9 and left(d, 1) = '7' then d := '221' || d; end if;
  new.telephone := d;
  if tg_op = 'INSERT' and (select count(*) from annonces where user_id = new.user_id) >= 50 then
    raise exception 'Limite de 50 annonces atteinte. Supprimez-en avant d''en publier.';
  end if;
  return new;
end $$;
drop trigger if exists annonces_avant_ecriture on annonces;
create trigger annonces_avant_ecriture before insert or update on annonces
  for each row execute function annonces_avant_ecriture();

-- 5) Nettoyage + limites : prix du marché (1 signalement / jour / produit+marché, 20 / jour au total)
create or replace function prix_avant_ecriture() returns trigger
language plpgsql set search_path = public as $$
begin
  new.produit := initcap(regexp_replace(btrim(new.produit), '\s+', ' ', 'g'));
  new.marche  := regexp_replace(btrim(new.marche), '\s+', ' ', 'g');
  if exists (select 1 from prix_marche where user_id = new.user_id
             and lower(produit) = lower(new.produit) and lower(marche) = lower(new.marche)
             and created_at > now() - interval '1 day') then
    raise exception 'Vous avez déjà signalé ce prix aujourd''hui pour ce marché.';
  end if;
  if (select count(*) from prix_marche where user_id = new.user_id and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Limite de 20 signalements par jour atteinte.';
  end if;
  return new;
end $$;
drop trigger if exists prix_avant_ecriture on prix_marche;
create trigger prix_avant_ecriture before insert on prix_marche
  for each row execute function prix_avant_ecriture();

-- 6) Prix du jour = médiane des signalements des 48 dernières heures
create or replace view prix_du_jour with (security_invoker = true) as
select min(produit) as produit,
       min(marche)  as marche,
       round(percentile_cont(0.5) within group (order by prix_kg))::int as prix_kg,
       count(*)::int as nb_signalements,
       max(created_at) as maj
from prix_marche
where created_at > now() - interval '48 hours'
group by lower(btrim(produit)), lower(btrim(marche));
grant select on prix_du_jour to anon, authenticated;

-- 7) Anciennes lignes sans propriétaire : à rattacher à ton compte si besoin
--    (remplace l'UUID par le tien : Authentication > Users)
-- update annonces set user_id = '00000000-0000-0000-0000-000000000000' where user_id is null;
