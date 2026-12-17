begin;
select set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
insert into auth.users(id) values (auth.uid());
set local role authenticated;
insert into public.rp_ciclo_sync(fazenda,revisao,envio,dados) select 'TESTE',i,gen_random_uuid(),'{"name":"Teste","animals":[]}'::jsonb from generate_series(1,2) i;
do $$
begin
 if (select count(*) from public.rp_atuais())<>1 or (select revisao from public.rp_atuais())<>2 then raise exception 'falha leitura';end if;
 begin
 insert into public.rp_ciclo_sync(fazenda,revisao,envio,dados) values('TESTE',2,gen_random_uuid(),'{"name":"Teste","animals":[]}');
 raise exception 'duplicou';exception when unique_violation then null;end;
 perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
 if exists(select from public.rp_ciclo_sync) then raise exception 'falha RLS';end if;
 if has_table_privilege('anon','public.rp_ciclo_sync','select') or has_table_privilege('authenticated','public.rp_ciclo_sync','update') then raise exception 'permissoes';end if;
end $$;
select 'OK' as teste;
rollback;
