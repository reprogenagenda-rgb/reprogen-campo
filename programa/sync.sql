create table public.rp_ciclo_sync (
 titular uuid not null default auth.uid() references auth.users(id) on delete cascade,
 fazenda text not null check(length(fazenda) between 1 and 180 and fazenda=upper(trim(fazenda))),
 revisao integer not null check(revisao>0),
 envio uuid not null,
 recebido timestamptz not null default clock_timestamp(),
 dados jsonb not null check(coalesce(jsonb_typeof(dados->'animals')='array' and upper(trim(dados->>'name'))=fazenda,false)),
 primary key(titular,fazenda,revisao),unique(titular,envio)
);
alter table public.rp_ciclo_sync enable row level security;
revoke all on public.rp_ciclo_sync from public,anon,authenticated;
grant select, insert(fazenda,revisao,envio,dados) on public.rp_ciclo_sync to authenticated;
create policy so_titular on public.rp_ciclo_sync for select to authenticated using (titular=(select auth.uid()));
create policy adicionar on public.rp_ciclo_sync for insert to authenticated with check(titular=(select auth.uid()));
create function public.rp_atuais() returns table(fazenda text,revisao integer,envio uuid,recebido timestamptz)
language sql stable security invoker set search_path='' as $$
select distinct on(s.fazenda) s.fazenda,s.revisao,s.envio,s.recebido from public.rp_ciclo_sync s where s.titular=(select auth.uid()) order by s.fazenda,s.revisao desc
$$;
revoke execute on function public.rp_atuais() from public,anon;
grant execute on function public.rp_atuais() to authenticated;
