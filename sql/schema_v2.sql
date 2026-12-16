-- 1) Annonces liées à leur auteur
alter table annonces add column if not exists user_id uuid references auth.users(id) default auth.uid();

drop policy if exists "publication publique" on annonces;
create policy "publier si connecté" on annonces for insert to authenticated with check (user_id = auth.uid());
create policy "modifier ses annonces" on annonces for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "supprimer ses annonces" on annonces for delete to authenticated using (user_id = auth.uid());

-- 2) Prix du jour
create table if not exists prix_marche (
  id bigint generated always as identity primary key,
  produit text not null check (char_length(produit) between 2 and 60),
  marche text not null check (char_length(marche) between 2 and 80),
  prix_kg integer not null check (prix_kg > 0),
  user_id uuid references auth.users(id) default auth.uid(),
  created_at timestamptz not null default now()
);
alter table prix_marche enable row level security;
create policy "lecture publique prix" on prix_marche for select using (true);
create policy "signaler un prix si connecté" on prix_marche for insert to authenticated with check (user_id = auth.uid());
create policy "supprimer ses prix" on prix_marche for delete to authenticated using (user_id = auth.uid());

insert into prix_marche (produit, marche, prix_kg) values
('Oignon','Marché de Thiès',340),
('Tomate','Marché de Thiès',410),
('Arachide','Marché de Tivaouane',470),
('Mil','Marché de Mbour',310);
