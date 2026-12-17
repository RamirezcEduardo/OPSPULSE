create or replace function public.uca_evolutivo() returns json language sql stable set search_path to 'public' as $$
  select coalesce(json_agg(json_build_array(corte, area, pasillo, oc, pos) order by corte, area, pasillo), '[]'::json)
  from (select corte, area, pasillo, sum(ocupadas)::int oc, sum(posiciones)::int pos from uca_historial group by 1,2,3) t
$$;
grant execute on function public.uca_evolutivo() to authenticated;
