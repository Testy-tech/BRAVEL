-- Keep privileged implementations outside PostgREST's exposed public schema.
-- Public entry points are SECURITY INVOKER wrappers; existing internal authorization is unchanged.
create schema if not exists private;
revoke all on schema private from public,anon;
grant usage on schema private to authenticated,service_role;
do $$
declare f record; arguments text; result_type text; placeholders text; volatility text;
begin
 for f in select p.oid,p.proname,p.pronargs,p.provolatile,pg_get_function_identity_arguments(p.oid) identity_args,
                 pg_get_function_arguments(p.oid) full_args,pg_get_function_result(p.oid) result_type
          from pg_proc p join pg_namespace n on n.oid=p.pronamespace
          where n.nspname='public' and p.prosecdef and has_function_privilege('authenticated',p.oid,'EXECUTE')
 loop
  select coalesce(string_agg('$'||i,', '),'') into placeholders from generate_series(1,f.pronargs) i;
  volatility := case f.provolatile when 's' then 'stable' when 'i' then 'immutable' else 'volatile' end;
  execute format('alter function public.%I(%s) set schema private',f.proname,f.identity_args);
  execute format('create function public.%I(%s) returns %s language sql %s security invoker set search_path = '''' as $body$ select * from private.%I(%s) $body$',f.proname,f.full_args,f.result_type,volatility,f.proname,placeholders);
  execute format('revoke all on function public.%I(%s) from public,anon',f.proname,f.identity_args);
  execute format('grant execute on function public.%I(%s) to authenticated,service_role',f.proname,f.identity_args);
 end loop;
end; $$;
-- Combine equivalent SELECT policies rather than running several permissive checks per row.
do $$
declare t text; p record; expression text;
begin
 foreach t in array array['chat_messages','connections','consents','matter_requests','request_recipients'] loop
  expression := '';
  for p in select policyname,qual from pg_policies where schemaname='public' and tablename=t and cmd='SELECT' loop
   expression := expression || case when expression='' then '' else ' OR ' end || '(' || p.qual || ')';
   execute format('drop policy %I on public.%I',p.policyname,t);
  end loop;
  execute format('create policy "Authorised readers" on public.%I for select to authenticated using (%s)',t,expression);
 end loop;
end; $$;
drop policy "Admins manage templates" on public.templates;
create policy "Admins insert templates" on public.templates for insert to authenticated with check ((select public.is_platform_admin()));
create policy "Admins update templates" on public.templates for update to authenticated using ((select public.is_platform_admin())) with check ((select public.is_platform_admin()));
create policy "Admins delete templates" on public.templates for delete to authenticated using ((select public.is_platform_admin()));
