-- picking_dash: agrega 'fin_area' = hora del último empaque por área (para mostrar a qué hora cerró).
do $$
declare d text := pg_get_functiondef('public.picking_dash'::regproc);
declare o text := ' ''area_hora'',';
declare n text := ' ''fin_area'', (select jsonb_object_agg(a, t) from (select area a, max(hora_empac) t from c group by 1) x),
 ''area_hora'',';
begin
  if position('fin_area' in d) = 0 and position(o in d) > 0 then execute replace(d, o, n); end if;
end $$;
