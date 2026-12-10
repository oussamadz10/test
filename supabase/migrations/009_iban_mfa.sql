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
