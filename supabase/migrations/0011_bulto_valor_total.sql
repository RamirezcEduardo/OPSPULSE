-- v_bulto: si "Val tot" del archivo vino con el costo unitario (≈ producto.costo_unitario y más de 1 und),
-- el valor total se calcula como cantidad × costo. Se aplica con replace sobre la definición vigente.
do $$
declare d text := pg_get_viewdef('public.v_bulto'::regclass);
declare o text := 'COALESCE(x.val_tot, round((COALESCE(x.cantidad_actual, (0)::numeric) * p.costo_unitario), 2)) AS valor_total';
declare n text := 'CASE WHEN ((x.val_tot IS NOT NULL) AND (p.costo_unitario IS NOT NULL) AND (COALESCE(x.cantidad_actual, (0)::numeric) > (1)::numeric) AND (abs((x.val_tot - p.costo_unitario)) < 0.05)) THEN round((x.cantidad_actual * p.costo_unitario), 2) ELSE COALESCE(x.val_tot, round((COALESCE(x.cantidad_actual, (0)::numeric) * p.costo_unitario), 2)) END AS valor_total';
begin
  if position(o in d) > 0 then
    execute 'create or replace view public.v_bulto with (security_invoker=on) as ' || replace(d, o, n);
  end if;
end $$;
