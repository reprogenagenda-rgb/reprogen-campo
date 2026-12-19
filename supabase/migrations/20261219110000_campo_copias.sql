create table public.campo_copias (
 titular uuid not null default auth.uid() references auth.users(id) on delete cascade,
 fazenda text not null check(length(trim(fazenda)) between 1 and 160),
 versao integer not null check(versao>0),
 criado_em timestamptz not null default now(),
 animais jsonb not null check(jsonb_typeof(animais)='object' and animais <> '{}'::jsonb),
 primary key(titular,fazenda,versao)
);
alter table public.campo_copias enable row level security;
revoke all on public.campo_copias from anon, authenticated, public;
grant select,insert on public.campo_copias to authenticated;
create policy ler_proprias on public.campo_copias for select to authenticated using(titular=(select auth.uid()));
create policy salvar_proprias on public.campo_copias for insert to authenticated with check(titular=(select auth.uid()));