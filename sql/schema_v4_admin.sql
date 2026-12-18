-- Suuf — schema v4 : ADMINISTRATION (à exécuter APRÈS schema_v3.sql). Relançable sans erreur.
-- Si vous relancez schema_v3.sql un jour, relancez ensuite ce fichier (v3 remet les règles d'affichage à zéro).
--
-- Principe : la sécurité est ici, dans la base. La page admin.html n'est qu'une interface :
-- sans la ligne correspondante dans la table "admins", toutes les actions sont refusées.

-- 1) Tables : administrateurs, comptes suspendus, journal des actions
create table if not exists admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists bannis (
  user_id uuid primary key references auth.users(id) on delete cascade,
  raison text,
  par uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists admin_log (
  id bigint generated always as identity primary key,
  admin_id uuid references auth.users(id) on delete set null,
  action text not null,
  cible text,
  detail jsonb,
  created_at timestamptz not null default now()
);
alter table admins enable row level security;     -- aucune règle : personne n'y touche directement
alter table bannis enable row level security;
alter table admin_log enable row level security;
revoke all on admins, bannis, admin_log from anon;

-- 2) Fonctions de contrôle
create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
$$;
revoke all on function is_admin() from public, anon;
grant execute on function is_admin() to authenticated;

create or replace function assert_admin() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'Accès réservé aux administrateurs.' using errcode = '42501';
  end if;
end $$;
revoke all on function assert_admin() from public, anon, authenticated;

create or replace function admin_journal(p_action text, p_cible text, p_detail jsonb default null) returns void
language sql security definer set search_path = public as $$
  insert into public.admin_log (admin_id, action, cible, detail) values (auth.uid(), p_action, p_cible, p_detail)
$$;
revoke all on function admin_journal(text, text, jsonb) from public, anon, authenticated;

-- 3) Lecture réservée aux administrateurs
drop policy if exists "admin lit les annonces" on annonces;
create policy "admin lit les annonces" on annonces for select to authenticated using (is_admin());
drop policy if exists "admin lit les bannis" on bannis;
create policy "admin lit les bannis" on bannis for select to authenticated using (is_admin());
drop policy if exists "admin lit le journal" on admin_log;
create policy "admin lit le journal" on admin_log for select to authenticated using (is_admin());

-- 4) Annonces masquables (réversible, sans rien supprimer)
alter table annonces add column if not exists masquee boolean not null default false;
drop policy if exists "lecture annonces actives" on annonces;
create policy "lecture annonces actives" on annonces for select using (expire_le > now() and not masquee);

-- 5) Protections : un utilisateur ne peut ni se démasquer, ni prolonger son annonce, ni publier s'il est suspendu
create or replace function annonces_protection() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    if exists (select 1 from public.bannis where user_id = new.user_id) then
      raise exception 'Votre compte est suspendu : vous ne pouvez plus publier.';
    end if;
    new.masquee := false;
    new.expire_le := now() + interval '30 days';
    new.created_at := now();
  else
    new.masquee := old.masquee; new.user_id := old.user_id;
    new.expire_le := old.expire_le; new.created_at := old.created_at;
  end if;
  return new;
end $$;
drop trigger if exists annonces_protection on annonces;
create trigger annonces_protection before insert or update on annonces
  for each row execute function annonces_protection();

create or replace function prix_protection() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.is_admin() then return new; end if;
  if exists (select 1 from public.bannis where user_id = new.user_id) then
    raise exception 'Votre compte est suspendu : vous ne pouvez plus signaler de prix.';
  end if;
  new.created_at := now();
  return new;
end $$;
drop trigger if exists prix_protection on prix_marche;
create trigger prix_protection before insert on prix_marche
  for each row execute function prix_protection();

-- 6) Actions d'administration (toutes journalisées)
create or replace function admin_stats() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  perform assert_admin();
  return json_build_object(
    'annonces_total',    (select count(*) from annonces),
    'annonces_actives',  (select count(*) from annonces where expire_le > now() and not masquee),
    'annonces_masquees', (select count(*) from annonces where masquee),
    'annonces_expirees', (select count(*) from annonces where expire_le <= now()),
    'annonces_7j',       (select count(*) from annonces where created_at > now() - interval '7 days'),
    'prix_48h',          (select count(*) from prix_marche where created_at > now() - interval '48 hours'),
    'comptes',           (select count(*) from auth.users),
    'comptes_7j',        (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'bannis',            (select count(*) from bannis)
  );
end $$;

create or replace function admin_utilisateurs(p_limite int default 300)
returns table (uid uuid, mail text, tel text, cree_le timestamptz, derniere_connexion timestamptz,
               nb_annonces int, nb_prix int, banni boolean, est_admin boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  perform assert_admin();
  return query
    select u.id, u.email::text, (u.raw_user_meta_data ->> 'phone')::text, u.created_at, u.last_sign_in_at,
           (select count(*)::int from annonces a where a.user_id = u.id),
           (select count(*)::int from prix_marche p where p.user_id = u.id),
           exists (select 1 from bannis b where b.user_id = u.id),
           exists (select 1 from admins ad where ad.user_id = u.id)
    from auth.users u
    order by u.created_at desc
    limit greatest(1, least(coalesce(p_limite, 300), 1000));
end $$;

create or replace function admin_masquer_annonce(p_id bigint, p_masquer boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform assert_admin();
  update annonces set masquee = p_masquer where id = p_id;
  if not found then raise exception 'Annonce introuvable.'; end if;
  perform admin_journal(case when p_masquer then 'masquer_annonce' else 'afficher_annonce' end, p_id::text, null);
end $$;

create or replace function admin_supprimer_annonce(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare d jsonb;
begin
  perform assert_admin();
  select jsonb_build_object('produit', produit, 'zone', zone, 'user_id', user_id) into d from annonces where id = p_id;
  if d is null then raise exception 'Annonce introuvable.'; end if;
  delete from annonces where id = p_id;
  perform admin_journal('supprimer_annonce', p_id::text, d);
end $$;

create or replace function admin_supprimer_prix(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
declare d jsonb;
begin
  perform assert_admin();
  select jsonb_build_object('produit', produit, 'marche', marche, 'prix_kg', prix_kg, 'user_id', user_id) into d from prix_marche where id = p_id;
  if d is null then raise exception 'Signalement introuvable.'; end if;
  delete from prix_marche where id = p_id;
  perform admin_journal('supprimer_prix', p_id::text, d);
end $$;

create or replace function admin_bannir(p_user uuid, p_raison text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform assert_admin();
  if p_user = auth.uid() then raise exception 'Vous ne pouvez pas suspendre votre propre compte.'; end if;
  if exists (select 1 from admins where user_id = p_user) then raise exception 'Impossible de suspendre un administrateur.'; end if;
  insert into bannis (user_id, raison, par) values (p_user, nullif(btrim(p_raison), ''), auth.uid())
    on conflict (user_id) do update set raison = excluded.raison, par = excluded.par;
  update annonces set masquee = true where user_id = p_user;
  perform admin_journal('suspendre_compte', p_user::text, jsonb_build_object('raison', nullif(btrim(p_raison), '')));
end $$;

create or replace function admin_debannir(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform assert_admin();
  delete from bannis where user_id = p_user;
  perform admin_journal('reactiver_compte', p_user::text, null);
end $$;

-- Suppression d'un compte et de toutes ses données (demande d'effacement)
create or replace function admin_supprimer_utilisateur(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare d jsonb;
begin
  perform assert_admin();
  if p_user = auth.uid() then raise exception 'Vous ne pouvez pas supprimer votre propre compte.'; end if;
  if exists (select 1 from admins where user_id = p_user) then raise exception 'Impossible de supprimer un administrateur.'; end if;
  select jsonb_build_object('annonces', (select count(*) from annonces where user_id = p_user),
                            'prix', (select count(*) from prix_marche where user_id = p_user)) into d;
  perform admin_journal('supprimer_compte', p_user::text, d);
  delete from annonces where user_id = p_user;
  delete from prix_marche where user_id = p_user;
  delete from auth.users where id = p_user;
  if not found then raise exception 'Compte introuvable.'; end if;
end $$;

do $$
declare f text;
begin
  foreach f in array array[
    'admin_stats()', 'admin_utilisateurs(int)', 'admin_masquer_annonce(bigint, boolean)', 'admin_supprimer_annonce(bigint)',
    'admin_supprimer_prix(bigint)', 'admin_bannir(uuid, text)', 'admin_debannir(uuid)', 'admin_supprimer_utilisateur(uuid)'
  ] loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;

-- 7) PREMIER ADMINISTRATEUR : à faire UNE fois, dans l'éditeur SQL de Supabase.
--    Créez d'abord votre compte sur le site, puis exécutez UNE de ces deux lignes (en adaptant) :
--
--    a) compte créé avec un e-mail :
--       insert into admins (user_id) select id from auth.users where email = 'vous@exemple.com' on conflict do nothing;
--
--    b) compte créé avec un numéro (identifiant technique « 221771234567@… ») :
--       insert into admins (user_id) select id from auth.users where raw_user_meta_data ->> 'phone' = '221771234567' on conflict do nothing;
--
--    Pour retirer un administrateur :  delete from admins where user_id = '...';
