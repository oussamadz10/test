-- ChronoDevis – schéma Supabase
-- À exécuter une seule fois : Supabase > SQL Editor > New query > coller > Run.

-- ============ Profils artisans (1 par compte) ============
create table if not exists public.profiles (
  id                  uuid primary key references auth.users(id) on delete cascade,
  email               text,
  company_name        text default '',
  legal_form          text default 'micro',          -- micro, ei, eurl, sarl, sasu, sas, sa, scop, autre
  trades              text[] default '{}',           -- plombier, electricien, macon, ...
  siret               text default '',
  rcs_rm              text default '',               -- RCS / Répertoire des Métiers
  vat_regime          text default 'franchise',      -- franchise | assujetti
  vat_number          text default '',
  default_vat_rate    numeric default 20,            -- 20 | 10 | 5.5
  address             text default '',
  postal_code         text default '',
  city                text default '',
  phone               text default '',
  contact_email       text default '',
  website             text default '',
  insurance           text default '',               -- assurance décennale / RC pro
  mediator            text default '',
  hourly_rate         numeric,                       -- vide = l'IA décide
  travel_fee          numeric,                       -- vide = l'IA décide
  service_radius_km   int default 50,
  quote_validity_days int default 30,
  payment_terms       text default 'Acompte de 30 % à la commande, solde à la fin des travaux.',
  accent_color        text default '#f97316',
  logo_url            text default '',
  slug                text unique,
  lang                text default 'fr',
  public_page_enabled boolean default true,
  -- abonnement (modifié uniquement par le serveur)
  trial_ends_at       timestamptz default (now() + interval '7 days'),
  plan                text default 'trial',          -- trial | essentiel | pro
  billing_interval    text default '',               -- month | year
  sub_status          text default 'trialing',       -- trialing | active | past_due | canceled
  current_period_end  timestamptz,
  stripe_customer_id  text,
  stripe_subscription_id text,
  ai_month            text default to_char(now(), 'YYYY-MM'),
  ai_used             int default 0,
  quote_counter       int default 0,
  created_at          timestamptz default now(),
  updated_at          timestamptz default now()
);

-- ============ Devis ============
create table if not exists public.quotes (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles(id) on delete cascade,
  number        text,
  status        text default 'draft',                -- draft | sent | accepted | refused
  client_name   text default '',
  client_email  text default '',
  client_phone  text default '',
  client_address text default '',
  title         text default '',
  data          jsonb default '{}'::jsonb,           -- lignes, étapes, hypothèses, TVA...
  total_ht      numeric default 0,
  total_ttc     numeric default 0,
  request_id    uuid,
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);
create index if not exists quotes_user_idx on public.quotes(user_id, created_at desc);

-- ============ Demandes reçues via la page client ============
create table if not exists public.requests (
  id            uuid primary key default gen_random_uuid(),
  artisan_id    uuid not null references public.profiles(id) on delete cascade,
  status        text default 'new',                  -- new | contacted | quoted | won | lost
  client_name   text default '',
  client_email  text default '',
  client_phone  text default '',
  client_city   text default '',
  description   text default '',
  estimate      jsonb default '{}'::jsonb,
  photos_count  int default 0,
  created_at    timestamptz default now()
);
create index if not exists requests_artisan_idx on public.requests(artisan_id, created_at desc);

-- ============ Sécurité (RLS) ============
alter table public.profiles enable row level security;
alter table public.quotes   enable row level security;
alter table public.requests enable row level security;

drop policy if exists "profil: lecture" on public.profiles;
create policy "profil: lecture" on public.profiles for select using (auth.uid() = id);
drop policy if exists "profil: modification" on public.profiles;
create policy "profil: modification" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "devis: tout" on public.quotes;
create policy "devis: tout" on public.quotes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "demandes: lecture" on public.requests;
create policy "demandes: lecture" on public.requests for select using (auth.uid() = artisan_id);
drop policy if exists "demandes: modification" on public.requests;
create policy "demandes: modification" on public.requests for update using (auth.uid() = artisan_id);
drop policy if exists "demandes: suppression" on public.requests;
create policy "demandes: suppression" on public.requests for delete using (auth.uid() = artisan_id);

-- L'artisan ne peut pas modifier lui-même son abonnement, son essai ou son quota
create or replace function public.protect_billing_fields() returns trigger language plpgsql as $$
begin
  if current_user in ('authenticated', 'anon') then          -- requêtes venant du navigateur
    new.trial_ends_at := old.trial_ends_at;  new.plan := old.plan;  new.sub_status := old.sub_status;
    new.billing_interval := old.billing_interval;  new.current_period_end := old.current_period_end;
    new.stripe_customer_id := old.stripe_customer_id;  new.stripe_subscription_id := old.stripe_subscription_id;
    new.ai_month := old.ai_month;  new.ai_used := old.ai_used;  new.email := old.email;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists profiles_protect on public.profiles;
create trigger profiles_protect before update on public.profiles for each row execute function public.protect_billing_fields();

-- Numérotation des devis : D-2026-0001 (atomique)
create or replace function public.next_quote_number() returns text language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update public.profiles set quote_counter = quote_counter + 1 where id = auth.uid() returning quote_counter into n;
  return 'D-' || to_char(now(), 'YYYY') || '-' || lpad(n::text, 4, '0');
end $$;
grant execute on function public.next_quote_number() to authenticated;

-- Création automatique du profil (essai 7 jours) à l'inscription
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, contact_email, slug, lang)
  values (new.id, new.email, new.email,
          'artisan-' || substr(replace(new.id::text, '-', ''), 1, 8),
          coalesce(new.raw_user_meta_data->>'lang', 'fr'))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ============ Bibliothèque de prix ============
create table if not exists public.catalog (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  kind        text not null default 'material',        -- material | labor | other
  label       text not null,
  unit        text not null default 'u',
  unit_price  numeric not null default 0,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);
create index if not exists catalog_user_idx on public.catalog(user_id, label);
alter table public.catalog enable row level security;
drop policy if exists "prix: tout" on public.catalog;
create policy "prix: tout" on public.catalog for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============ Anti-fraude ============
alter table public.profiles add column if not exists siret_verified   boolean not null default false;
alter table public.profiles add column if not exists siret_name       text;
alter table public.profiles add column if not exists siret_checked_at timestamptz;
create unique index if not exists profiles_siret_verified_uq on public.profiles(siret) where siret_verified;

alter table public.quotes add column if not exists verify_code text;
update public.quotes set verify_code = upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)) where verify_code is null;
alter table public.quotes alter column verify_code set default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
create unique index if not exists quotes_verify_uq on public.quotes(verify_code);

-- Champs de vérification modifiables uniquement par le serveur ; SIRET figé une fois vérifié
create or replace function public.protect_billing_fields() returns trigger language plpgsql as $$
begin
  if current_user in ('authenticated', 'anon') then
    new.trial_ends_at := old.trial_ends_at;  new.plan := old.plan;  new.sub_status := old.sub_status;
    new.billing_interval := old.billing_interval;  new.current_period_end := old.current_period_end;
    new.stripe_customer_id := old.stripe_customer_id;  new.stripe_subscription_id := old.stripe_subscription_id;
    new.ai_month := old.ai_month;  new.ai_used := old.ai_used;  new.email := old.email;
    new.siret_verified := old.siret_verified;  new.siret_name := old.siret_name;  new.siret_checked_at := old.siret_checked_at;
    if old.siret_verified then new.siret := old.siret; end if;
  end if;
  new.updated_at := now();
  return new;
end $$;

-- Le code de vérification d'un devis ne peut pas être choisi ni modifié depuis le navigateur
create or replace function public.protect_quote_code() returns trigger language plpgsql as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'UPDATE' then new.verify_code := old.verify_code;
    else new.verify_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)); end if;
  end if;
  return new;
end $$;
drop trigger if exists quotes_protect_code on public.quotes;
create trigger quotes_protect_code before insert or update on public.quotes for each row execute function public.protect_quote_code();

-- Signalements de documents suspects (lecture réservée au serveur)
create table if not exists public.reports (
  id          uuid primary key default gen_random_uuid(),
  verify_code text,
  message     text,
  contact     text,
  ip          text,
  created_at  timestamptz default now()
);
alter table public.reports enable row level security;

-- ============ Signature électronique ============
alter table public.quotes add column if not exists share_token    text;
alter table public.quotes add column if not exists signed_at      timestamptz;
alter table public.quotes add column if not exists signed_name    text;
alter table public.quotes add column if not exists signed_ip      text;
alter table public.quotes add column if not exists signature      text;
alter table public.quotes add column if not exists signed_hash    text;
alter table public.quotes add column if not exists declined_at    timestamptz;
alter table public.quotes add column if not exists decline_reason text;
update public.quotes set share_token = replace(gen_random_uuid()::text, '-', '') where share_token is null;
alter table public.quotes alter column share_token set default replace(gen_random_uuid()::text, '-', '');
create unique index if not exists quotes_share_uq on public.quotes(share_token);

-- Codes et signature gérés uniquement par le serveur ; un devis signé ne peut plus être modifié
create or replace function public.protect_quote_code() returns trigger language plpgsql as $$
begin
  if current_user in ('authenticated', 'anon') then
    if tg_op = 'INSERT' then
      new.verify_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
      new.share_token := replace(gen_random_uuid()::text, '-', '');
      new.signed_at := null; new.signed_name := null; new.signed_ip := null; new.signature := null; new.signed_hash := null;
      new.declined_at := null; new.decline_reason := null;
    else
      if old.signed_at is not null and (new.data, new.total_ht, new.total_ttc, new.title, new.number, new.client_name, new.client_address, new.client_email, new.client_phone)
         is distinct from (old.data, old.total_ht, old.total_ttc, old.title, old.number, old.client_name, old.client_address, old.client_email, old.client_phone) then
        raise exception 'DEVIS_SIGNE: un devis signé ne peut plus être modifié';
      end if;
      new.verify_code := old.verify_code; new.share_token := old.share_token;
      new.signed_at := old.signed_at; new.signed_name := old.signed_name; new.signed_ip := old.signed_ip; new.signature := old.signature; new.signed_hash := old.signed_hash;
      new.declined_at := old.declined_at; new.decline_reason := old.decline_reason;
      if old.signed_at is not null then new.status := 'accepted'; end if;
      new.updated_at := now();
    end if;
  end if;
  return new;
end $$;
create or replace trigger quotes_protect_code before insert or update on public.quotes for each row execute function public.protect_quote_code();

create or replace function public.protect_signed_delete() returns trigger language plpgsql as $$
begin
  if old.signed_at is not null and current_user in ('authenticated', 'anon') then
    raise exception 'DEVIS_SIGNE: un devis signé ne peut pas être supprimé';
  end if;
  return old;
end $$;
create or replace trigger quotes_protect_delete before delete on public.quotes for each row execute function public.protect_signed_delete();
-- ============ Parrainage : 1 mois offert au parrain et au filleul ============
-- Chaque artisan a un code (lien chronodevisia.fr/?ref=CODE). Le filleul est rattaché à l'inscription.
-- La récompense est versée par le serveur (crédit Stripe) quand le filleul a payé et vérifié son SIRET.
alter table public.profiles add column if not exists ref_code text;
alter table public.profiles add column if not exists referred_by uuid references public.profiles(id) on delete set null;
alter table public.profiles add column if not exists ref_rewarded_at timestamptz;
alter table public.profiles add column if not exists ref_earned_months int not null default 0;

update public.profiles set ref_code = upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)) where ref_code is null;
alter table public.profiles alter column ref_code set default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
create unique index if not exists profiles_ref_code_key on public.profiles (ref_code);
create index if not exists profiles_referred_by_idx on public.profiles (referred_by);

-- Champs de parrainage non modifiables depuis le navigateur
create or replace function public.protect_billing_fields() returns trigger language plpgsql as $$
begin
  if current_user in ('authenticated', 'anon') then
    new.trial_ends_at := old.trial_ends_at;  new.plan := old.plan;  new.sub_status := old.sub_status;
    new.billing_interval := old.billing_interval;  new.current_period_end := old.current_period_end;
    new.stripe_customer_id := old.stripe_customer_id;  new.stripe_subscription_id := old.stripe_subscription_id;
    new.ai_month := old.ai_month;  new.ai_used := old.ai_used;  new.email := old.email;
    new.siret_verified := old.siret_verified;  new.siret_name := old.siret_name;  new.siret_checked_at := old.siret_checked_at;
    if old.siret_verified then new.siret := old.siret; end if;
    new.ref_code := old.ref_code;  new.referred_by := old.referred_by;
    new.ref_rewarded_at := old.ref_rewarded_at;  new.ref_earned_months := old.ref_earned_months;
  end if;
  new.updated_at := now();
  return new;
end $$;

-- Inscription : rattachement au parrain si un code valide est transmis (métadonnée « ref »)
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, contact_email, slug, lang, referred_by)
  values (new.id, new.email, new.email,
          'artisan-' || substr(replace(new.id::text, '-', ''), 1, 8),
          coalesce(new.raw_user_meta_data->>'lang', 'fr'),
          (select p.id from public.profiles p
            where p.ref_code = upper(left(coalesce(new.raw_user_meta_data->>'ref', ''), 12)) and p.ref_code <> '' limit 1))
  on conflict (id) do nothing;
  return new;
end $$;

notify pgrst, 'reload schema';

-- 006 – Limitation du nombre de requêtes partagée entre toutes les fonctions Vercel.
-- La clé est un hachage SHA-256 (IP + point d'accès) calculé côté serveur : aucune IP en clair.
create table if not exists public.rate_hits (
    key          text primary key,
    hits         integer     not null default 0,
    window_start timestamptz not null default now()
);
alter table public.rate_hits enable row level security;   -- aucune politique : accès réservé à la clé service

create or replace function public.rate_hit(p_key text, p_max integer, p_window integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare n integer;
begin
    insert into public.rate_hits as r (key, hits, window_start)
    values (p_key, 1, now())
    on conflict (key) do update set
        hits         = case when r.window_start < now() - make_interval(secs => p_window) then 1 else r.hits + 1 end,
        window_start = case when r.window_start < now() - make_interval(secs => p_window) then now() else r.window_start end
    returning hits into n;
    if random() < 0.01 then
        delete from public.rate_hits where window_start < now() - interval '2 days';
    end if;
    return n > p_max;
end;
$$;

revoke all on function public.rate_hit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.rate_hit(text, integer, integer) to service_role;
revoke all on table public.rate_hits from anon, authenticated;

-- 007 – Factures, factures d'acompte et de solde.
-- Numérotation continue attribuée par la base (F-AAAA-NNNN), sans trou ni doublon.
-- Une facture émise ne peut plus être modifiée ni supprimée depuis le navigateur :
-- seuls le statut de paiement et le suivi des relances peuvent changer.
alter table public.profiles add column if not exists invoice_counter int not null default 0;

create table if not exists public.invoices (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references public.profiles(id) on delete cascade,
  quote_id         uuid references public.quotes(id) on delete set null,
  number           text,
  kind             text not null default 'invoice' check (kind in ('invoice', 'deposit', 'balance')),
  status           text not null default 'issued' check (status in ('issued', 'paid')),
  issue_date       date not null default current_date,
  due_date         date,
  service_date     date,
  client_name      text default '',
  client_email     text default '',
  client_phone     text default '',
  client_address   text default '',
  client_siren     text default '',
  title            text default '',
  data             jsonb default '{}'::jsonb,      -- lignes, TVA, acompte, acomptes déduits, copie du vendeur
  total_ht         numeric not null default 0,
  total_vat        numeric not null default 0,
  total_ttc        numeric not null default 0,
  prepaid          numeric not null default 0,      -- acomptes TTC déjà facturés (facture de solde)
  paid_at          timestamptz,
  payment_method   text default '',
  reminders        int not null default 0,
  last_reminder_at timestamptz,
  created_at       timestamptz default now()
);
create index if not exists invoices_user_idx on public.invoices(user_id, created_at desc);
create index if not exists invoices_quote_idx on public.invoices(quote_id);
create unique index if not exists invoices_number_uniq on public.invoices(user_id, number);

alter table public.invoices enable row level security;
drop policy if exists "factures: lecture" on public.invoices;
create policy "factures: lecture" on public.invoices for select using (auth.uid() = user_id);
drop policy if exists "factures: creation" on public.invoices;
create policy "factures: creation" on public.invoices for insert with check (auth.uid() = user_id);
drop policy if exists "factures: suivi" on public.invoices;
create policy "factures: suivi" on public.invoices for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
-- pas de politique de suppression : une facture ne se supprime pas

-- Numéro attribué à l'insertion, jamais par le navigateur
create or replace function public.invoice_number() returns trigger language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update public.profiles set invoice_counter = invoice_counter + 1 where id = new.user_id returning invoice_counter into n;
  new.issue_date := current_date;                       -- jamais antidatée
  new.number := 'F-' || to_char(new.issue_date, 'YYYY') || '-' || lpad(n::text, 4, '0');
  new.status := 'issued'; new.paid_at := null; new.reminders := 0; new.last_reminder_at := null;
  return new;
end $$;
drop trigger if exists invoices_number on public.invoices;
create trigger invoices_number before insert on public.invoices for each row execute function public.invoice_number();

-- Contenu figé après émission
create or replace function public.protect_invoice() returns trigger language plpgsql as $$
begin
  if current_user in ('authenticated', 'anon') then
    new.user_id := old.user_id; new.quote_id := old.quote_id; new.number := old.number; new.kind := old.kind;
    new.issue_date := old.issue_date; new.due_date := old.due_date; new.service_date := old.service_date;
    new.client_name := old.client_name; new.client_email := old.client_email; new.client_phone := old.client_phone;
    new.client_address := old.client_address; new.client_siren := old.client_siren; new.title := old.title; new.data := old.data;
    new.total_ht := old.total_ht; new.total_vat := old.total_vat; new.total_ttc := old.total_ttc; new.prepaid := old.prepaid;
    new.created_at := old.created_at;
    if new.status = 'issued' then new.paid_at := null; new.payment_method := ''; end if;
    if new.status = 'paid' and new.paid_at is null then new.paid_at := now(); end if;
  end if;
  return new;
end $$;
drop trigger if exists invoices_protect on public.invoices;
create trigger invoices_protect before update on public.invoices for each row execute function public.protect_invoice();

create or replace function public.protect_invoice_delete() returns trigger language plpgsql as $$
begin
  if current_user in ('authenticated', 'anon') then
    raise exception 'Une facture émise ne peut pas être supprimée (établissez un avoir).';
  end if;
  return old;
end $$;
drop trigger if exists invoices_no_delete on public.invoices;
create trigger invoices_no_delete before delete on public.invoices for each row execute function public.protect_invoice_delete();

-- Coordonnées de paiement et délai par défaut affichés sur les factures
alter table public.profiles add column if not exists iban text default '';
alter table public.profiles add column if not exists invoice_due_days int default 30;

-- 008 – Avoirs (notes de crédit).
-- Une facture erronée ne se modifie pas : on émet un avoir qui l'annule en totalité,
-- puis une nouvelle facture corrigée. Les avoirs ont leur propre numérotation (AV-AAAA-NNNN).
-- Le montant de l'avoir est recopié par la base depuis la facture annulée (jamais fourni par le navigateur).
alter table public.profiles add column if not exists credit_counter int not null default 0;

alter table public.invoices drop constraint if exists invoices_kind_check;
alter table public.invoices add constraint invoices_kind_check check (kind in ('invoice', 'deposit', 'balance', 'credit'));
alter table public.invoices drop constraint if exists invoices_status_check;
alter table public.invoices add constraint invoices_status_check check (status in ('issued', 'paid', 'cancelled'));

create or replace function public.invoice_number() returns trigger language plpgsql security definer set search_path = public as $$
declare n int; ref public.invoices%rowtype;
begin
  new.issue_date := current_date;                       -- jamais antidatée
  new.status := 'issued'; new.paid_at := null; new.reminders := 0; new.last_reminder_at := null;
  if new.kind = 'credit' then
    select * into ref from public.invoices
      where id = nullif(new.data->>'creditOf', '')::uuid and user_id = new.user_id and kind <> 'credit' and status <> 'cancelled'
      for update;
    if not found then raise exception 'Facture à annuler introuvable ou déjà annulée.'; end if;
    new.quote_id := ref.quote_id; new.due_date := null; new.service_date := ref.service_date;
    new.client_name := ref.client_name; new.client_email := ref.client_email; new.client_phone := ref.client_phone;
    new.client_address := ref.client_address; new.client_siren := ref.client_siren; new.title := ref.title;
    new.total_ht := ref.total_ht; new.total_vat := ref.total_vat; new.total_ttc := ref.total_ttc; new.prepaid := ref.prepaid;
    new.data := ref.data || jsonb_build_object('creditOf', ref.id, 'creditOfNumber', ref.number, 'creditOfDate', ref.issue_date, 'creditOfKind', ref.kind);
    update public.profiles set credit_counter = credit_counter + 1 where id = new.user_id returning credit_counter into n;
    new.number := 'AV-' || to_char(new.issue_date, 'YYYY') || '-' || lpad(n::text, 4, '0');
  else
    update public.profiles set invoice_counter = invoice_counter + 1 where id = new.user_id returning invoice_counter into n;
    new.number := 'F-' || to_char(new.issue_date, 'YYYY') || '-' || lpad(n::text, 4, '0');
  end if;
  return new;
end $$;

-- L'avoir émis annule la facture d'origine
create or replace function public.credit_cancels_invoice() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.kind = 'credit' then
    update public.invoices set status = 'cancelled' where id = (new.data->>'creditOf')::uuid and user_id = new.user_id;
  end if;
  return new;
end $$;
drop trigger if exists invoices_credit_cancel on public.invoices;
create trigger invoices_credit_cancel after insert on public.invoices for each row execute function public.credit_cancels_invoice();

-- Depuis le navigateur : seul le paiement change ; « annulée » ne se pose ni ne s'enlève à la main
create or replace function public.protect_invoice() returns trigger language plpgsql as $$
begin
  if current_user in ('authenticated', 'anon') then
    new.user_id := old.user_id; new.quote_id := old.quote_id; new.number := old.number; new.kind := old.kind;
    new.issue_date := old.issue_date; new.due_date := old.due_date; new.service_date := old.service_date;
    new.client_name := old.client_name; new.client_email := old.client_email; new.client_phone := old.client_phone;
    new.client_address := old.client_address; new.client_siren := old.client_siren; new.title := old.title; new.data := old.data;
    new.total_ht := old.total_ht; new.total_vat := old.total_vat; new.total_ttc := old.total_ttc; new.prepaid := old.prepaid;
    new.created_at := old.created_at;
    if old.status = 'cancelled' or old.kind = 'credit' or new.status = 'cancelled' then
      new.status := old.status; new.paid_at := old.paid_at; new.payment_method := old.payment_method;
    end if;
    if new.status = 'issued' then new.paid_at := null; new.payment_method := ''; end if;
    if new.status = 'paid' and new.paid_at is null then new.paid_at := now(); end if;
  end if;
  return new;
end $$;

-- 009 – Anti-fraude au RIB et double authentification.
--  1. Chaque facture reçoit un code de vérification (QR code imprimé) comme les devis.
--  2. Un changement d'IBAN n'est appliqué qu'après 72 heures ; pendant ce délai il est visible et annulable.
--     Si la double authentification est activée, changer l'IBAN exige une session vérifiée par code (aal2).
--  3. Double authentification : quand un artisan l'a activée, ses données ne sont accessibles
--     qu'avec une session confirmée par code (politiques restrictives, recommandées par Supabase).

-- ---------- 1. code de vérification des factures ----------
alter table public.invoices add column if not exists verify_code text;
update public.invoices set verify_code = upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)) where verify_code is null;
create unique index if not exists invoices_verify_uq on public.invoices(verify_code);

create or replace function public.invoice_verify_code() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' then new.verify_code := old.verify_code;
  else new.verify_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)); end if;
  return new;
end $$;
drop trigger if exists invoices_verify_code on public.invoices;
create trigger invoices_verify_code before insert or update on public.invoices for each row execute function public.invoice_verify_code();

-- ---------- 2. IBAN : délai de 72 h ----------
alter table public.profiles add column if not exists iban_pending text default '';
alter table public.profiles add column if not exists iban_pending_at timestamptz;
alter table public.profiles add column if not exists iban_changed_at timestamptz;

create or replace function public.has_mfa(uid uuid) returns boolean language sql stable security definer set search_path = public, auth as $$
  select exists (select 1 from auth.mfa_factors where user_id = uid and status = 'verified');
$$;
grant execute on function public.has_mfa(uuid) to authenticated;

create or replace function public.protect_iban() returns trigger language plpgsql security definer set search_path = public as $$
declare wanted text := regexp_replace(upper(coalesce(new.iban, '')), '\s', '', 'g');
begin
  if coalesce(auth.jwt()->>'role', '') <> 'authenticated' or current_setting('cd.trusted', true) = '1' then return new; end if;   -- service, SQL et fonctions internes : libres
  -- ces colonnes ne se modifient jamais directement depuis le navigateur
  new.iban_pending_at := old.iban_pending_at; new.iban_changed_at := old.iban_changed_at;
  if coalesce(new.iban_pending, '') <> coalesce(old.iban_pending, '') and coalesce(new.iban_pending, '') <> '' then
    new.iban_pending := old.iban_pending;                                    -- seul « annuler » ('') est permis
  end if;
  if coalesce(new.iban_pending, '') = '' and coalesce(old.iban_pending, '') <> '' then new.iban_pending_at := null; end if;
  if wanted = regexp_replace(upper(coalesce(old.iban, '')), '\s', '', 'g') then new.iban := old.iban; return new; end if;
  if public.has_mfa(old.id) and coalesce(auth.jwt()->>'aal', 'aal1') <> 'aal2' then
    raise exception 'Confirmez votre identité avec votre code de double authentification pour changer d''IBAN.';
  end if;
  if coalesce(old.iban, '') = '' then                                        -- premier IBAN : immédiat
    new.iban := new.iban; new.iban_changed_at := now();
  else                                                                        -- changement : en attente 72 h
    new.iban_pending := new.iban; new.iban_pending_at := now(); new.iban := old.iban;
  end if;
  return new;
end $$;
drop trigger if exists profiles_protect_iban on public.profiles;
create trigger profiles_protect_iban before update on public.profiles for each row execute function public.protect_iban();

-- Applique un IBAN en attente quand les 72 heures sont écoulées (appelé à l'ouverture de l'application)
create or replace function public.apply_pending_iban() returns void language plpgsql security definer set search_path = public as $$
begin
  perform set_config('cd.trusted', '1', true);
  update public.profiles set iban = iban_pending, iban_pending = '', iban_pending_at = null, iban_changed_at = now()
   where id = auth.uid() and coalesce(iban_pending, '') <> '' and iban_pending_at < now() - interval '72 hours';
  perform set_config('cd.trusted', '', true);
end $$;
grant execute on function public.apply_pending_iban() to authenticated;

-- ---------- 3. double authentification : politiques restrictives ----------
do $$
declare t text;
begin
  foreach t in array array['profiles', 'quotes', 'invoices', 'requests', 'catalog'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop policy if exists "mfa: code exigé si activé" on public.%I', t);
      execute format($p$create policy "mfa: code exigé si activé" on public.%I as restrictive to authenticated using (
        coalesce(auth.jwt()->>'aal', 'aal1') = 'aal2' or not public.has_mfa((select auth.uid())))$p$, t);
    end if;
  end loop;
end $$;
