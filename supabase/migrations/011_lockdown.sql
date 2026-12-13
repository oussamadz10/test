-- 011 : verrouillage (alertes du Security Advisor Supabase, déc. 2026)
-- 1. search_path figé sur toutes les fonctions de déclenchement
-- 2. aucune fonction appelable sans être connecté ; fonctions internes non appelables par l'API
-- 3. has_mfa ne renseigne que sur son propre compte
-- 4. le rôle « anon » (visiteur non connecté) n'a plus aucun accès direct aux tables :
--    les pages publiques passent toutes par les API serveur.

-- 1. search_path
alter function public.protect_billing_fields() set search_path = public;
alter function public.protect_quote_code()     set search_path = public;
alter function public.protect_signed_delete()  set search_path = public;
alter function public.protect_invoice()        set search_path = public;
alter function public.protect_invoice_delete() set search_path = public;
alter function public.invoice_verify_code()    set search_path = public;
alter function public.protect_profile_format() set search_path = public;

-- 3. has_mfa : uniquement pour l'utilisateur lui-même (les politiques l'appellent avec auth.uid())
create or replace function public.has_mfa(uid uuid) returns boolean language sql stable security definer set search_path = public, auth as $$
  select uid = (select auth.uid()) and exists (select 1 from auth.mfa_factors where user_id = uid and status = 'verified');
$$;

-- 2. droits d'exécution
revoke execute on function public.credit_cancels_invoice() from public, anon, authenticated;
revoke execute on function public.handle_new_user()        from public, anon, authenticated;
revoke execute on function public.invoice_number()         from public, anon, authenticated;
revoke execute on function public.protect_iban()           from public, anon, authenticated;
revoke execute on function public.protect_profile_format() from public, anon, authenticated;
revoke execute on function public.protect_billing_fields() from public, anon, authenticated;
revoke execute on function public.protect_quote_code()     from public, anon, authenticated;
revoke execute on function public.protect_signed_delete()  from public, anon, authenticated;
revoke execute on function public.protect_invoice()        from public, anon, authenticated;
revoke execute on function public.protect_invoice_delete() from public, anon, authenticated;
revoke execute on function public.invoice_verify_code()    from public, anon, authenticated;
revoke execute on function public.apply_pending_iban()     from public, anon;
revoke execute on function public.next_quote_number()      from public, anon;
revoke execute on function public.has_mfa(uuid)            from public, anon;
grant  execute on function public.apply_pending_iban()     to authenticated;
grant  execute on function public.next_quote_number()      to authenticated;
grant  execute on function public.has_mfa(uuid)            to authenticated;

-- 4. visiteurs non connectés : aucun accès direct aux tables
revoke all on all tables    in schema public from anon;
revoke all on all sequences in schema public from anon;
alter default privileges in schema public revoke all on tables    from anon;
alter default privileges in schema public revoke all on sequences from anon;
alter default privileges in schema public revoke execute on functions from anon, public;

notify pgrst, 'reload schema';
