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
