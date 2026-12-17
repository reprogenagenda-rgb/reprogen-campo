create table public.ciclo_versoes (
 id uuid primary key default gen_random_uuid(),
 titular uuid not null default auth.uid() references auth.users(id),
 criado_em timestamptz not null default now(),
 fazenda text not null check (length(trim(fazenda))>0),
 dados jsonb not null check (coalesce(
  dados->>'schema'='REPROGEN_CICLO_1' and jsonb_array_length(dados->'farms')=1
  and dados#>>'{farms,0,name}'=fazenda and jsonb_typeof(dados#>'{farms,0,animals}')='array',false))
);
create index ciclo_versoes_titular_data on public.ciclo_versoes(titular,criado_em desc);
alter table public.ciclo_versoes enable row level security;
revoke all on public.ciclo_versoes from public, anon, authenticated;
grant select, insert (fazenda,dados) on public.ciclo_versoes to authenticated;
create policy ler_proprias on public.ciclo_versoes for select to authenticated using ((select auth.uid())=titular);
create policy inserir_proprias on public.ciclo_versoes for insert to authenticated with check ((select auth.uid())=titular);
