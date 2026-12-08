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
