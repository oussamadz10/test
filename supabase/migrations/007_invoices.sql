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
  new.number := 'F-' || to_char(coalesce(new.issue_date, current_date), 'YYYY') || '-' || lpad(n::text, 4, '0');
  new.status := 'issued'; new.paid_at := null; new.reminders := 0; new.last_reminder_at := null;
  if new.issue_date is null or current_user in ('authenticated', 'anon') then new.issue_date := current_date; end if;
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
