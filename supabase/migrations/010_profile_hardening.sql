-- 010 : durcissement du profil (audit de sécurité, déc. 2026)
-- Depuis le navigateur, un artisan ne peut plus :
--   - modifier ses compteurs de numérotation (devis, factures, avoirs) : numérotation continue garantie ;
--   - enregistrer une adresse de page (slug), une couleur ou un logo hors format.
-- Les fonctions internes (numérotation, Stripe, SQL) ne sont pas concernées.

create or replace function public.protect_profile_format() returns trigger language plpgsql as $$
begin
  if current_user in ('authenticated', 'anon') then
    new.quote_counter := old.quote_counter;
    new.invoice_counter := old.invoice_counter;
    new.credit_counter := old.credit_counter;
    new.id := old.id;
    new.created_at := old.created_at;
    if new.slug is distinct from old.slug and (new.slug is null or new.slug !~ '^[a-z0-9][a-z0-9-]{2,39}$') then
      raise exception 'Adresse de page invalide (3 à 40 caractères : lettres minuscules, chiffres, tirets).';
    end if;
    if new.accent_color is distinct from old.accent_color and coalesce(new.accent_color, '') !~ '^(#[0-9a-fA-F]{6})?$' then
      new.accent_color := old.accent_color;
    end if;
    if new.logo_url is distinct from old.logo_url and coalesce(new.logo_url, '') <> ''
       and (length(new.logo_url) > 400000 or new.logo_url !~ '^(data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+|https://[^\s"''<>]+)$') then
      new.logo_url := old.logo_url;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists profiles_protect_format on public.profiles;
create trigger profiles_protect_format before update on public.profiles
  for each row execute function public.protect_profile_format();
