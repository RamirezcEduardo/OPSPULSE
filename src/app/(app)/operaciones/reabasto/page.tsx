import { normArea } from "@/lib/areas";
import { createClient } from "@/lib/supabase/server";
import { fmtFecha, fmtNum } from "@/lib/formato";
import { Barras, Kpis, agrupar } from "@/components/Graficos";
import { CargarActivos } from "./CargarActivos";
import { Asignar } from "./Asignar";
import { Programar } from "./Programar";
import { obtenerPermisos } from "@/lib/permisos";

export const dynamic = "force-dynamic";
type A = { id: number; fecha: string; auditor_asignado: string | null; auditor_id: string | null; area: string | null; usuario_reabasto: string | null; turno: string | null;
  cod_alternat: string; descripcion: string | null; ubicacion: string; cant_sistema: number | null; cant_fisica: number | null; diferencia: number | null; observacion: string | null; validado_en: string | null; hora_reabasto: string | null; cant_reabastecida: number | null };

export default async function ReabastoPage({ searchParams }: { searchParams: Promise<{ desde?: string; hasta?: string }> }) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { nivel } = await obtenerPermisos();
  const puedeEditar = nivel("/operaciones/reabasto") === "editar";
  const { data: auditores } = puedeEditar ? await supabase.rpc("listar_auditores") : { data: [] };
  const { data: ult } = await supabase.from("auditoria_activo").select("fecha").order("fecha", { ascending: false }).limit(1);
  const ultima = ult?.[0]?.fecha as string | undefined;
  const desde = sp.desde ?? ultima ?? new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });
  const hasta = sp.hasta ?? desde;
  const { data, error } = await supabase.from("auditoria_activo").select("*").gte("fecha", desde).lte("fecha", hasta).limit(20000);
  // Solo los usuarios presentes (la API devuelve máx. 1000 filas por consulta)
  const codigos = [...new Set(((data ?? []) as A[]).map((x) => x.usuario_reabasto).filter(Boolean) as string[])];
  const { data: uo } = codigos.length ? await supabase.from("usuario_operativo").select("usuario,nombre").in("usuario", codigos) : { data: [] };
  const nombres = new Map((uo ?? []).map((u) => [String(u.usuario).toLowerCase(), u.nombre as string]));
  const nom = (u: string | null) => (u ? nombres.get(u.toLowerCase()) ?? u : null);
  const r = ((data ?? []) as A[]).map((x) => ({ ...x, area: normArea(x.area), usuario_reabasto: nom(x.usuario_reabasto) }));
  const val = r.filter((x) => x.validado_en);
  const conf = val.filter((x) => Number(x.diferencia) === 0);
  const dif0 = val.filter((x) => Number(x.diferencia) !== 0);
  // Diferencia menor a un master pack = error de picking (no cuenta contra el reabasto)
  const skus = [...new Set(dif0.map((x) => x.cod_alternat))];
  const { data: pr } = skus.length ? await supabase.from("producto").select("cod_alternat,caja_estandar").in("cod_alternat", skus) : { data: [] };
  const cajas = new Map((pr ?? []).map((p) => [String(p.cod_alternat), Number(p.caja_estandar) || 0]));
  // Reabasto por unidades (lo reabastecido no es múltiplo del master pack): error de reabasto solo si falta igual o más de lo reabastecido.
  const dif = dif0.map((x) => { const c = cajas.get(x.cod_alternat) ?? 0, rb = Number(x.cant_reabastecida ?? 0), d = Number(x.diferencia);
    const porUnidades = rb > 0 && c > 1 && rb % c !== 0;
    return { ...x, caja: c, picking: porUnidades ? -d < rb : c > 1 && Math.abs(d) < c }; });
  const difReab = dif.filter((x) => !x.picking);
  const falt = dif.reduce((s, x) => s + Math.min(0, Number(x.diferencia)), 0);
  const sob = dif.reduce((s, x) => s + Math.max(0, Number(x.diferencia)), 0);
  const inp = "h-10 rounded-lg border border-borde bg-tarjeta px-2 text-sm text-texto";
  const avance = agrupar(r, (x) => x.auditor_asignado).map(([k, n]) => [k, Math.round((r.filter((x) => (x.auditor_asignado || "Sin dato") === k && x.validado_en).length / n) * 100)] as [string, number]);

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-sm text-suave">Seguimiento de operaciones</p><h1 className="text-2xl font-extrabold">Auditoría de reabasto</h1></div>
        <form className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-xs text-suave">Desde<input type="date" name="desde" defaultValue={desde} className={inp} /></label>
          <label className="flex flex-col gap-1 text-xs text-suave">Hasta<input type="date" name="hasta" defaultValue={hasta} className={inp} /></label>
          <button className="h-10 rounded-lg border border-borde bg-tarjeta px-3 text-sm">Ver</button>
        </form>
      </header>
      {puedeEditar && <CargarActivos />}
      {puedeEditar && r.length > 0 && <Programar filas={r as never} auditores={(auditores ?? []) as never} />}
      {puedeEditar && r.some((x) => x.auditor_id && !x.validado_en) && <Asignar filas={r as never} auditores={(auditores ?? []) as never} />}
      {error && <p className="rounded-xl bg-tarjeta p-4 text-sm text-marca-oscuro">{error.message}</p>}
      {!r.length ? <p className="rounded-xl bg-tarjeta p-6 text-sm text-suave">Sin activos cargados para {fmtFecha(desde + "T12:00:00-05:00")}{hasta !== desde ? ` – ${fmtFecha(hasta + "T12:00:00-05:00")}` : ""}.</p> : (<>
        <Kpis items={[
          { t: "Activos asignados", v: fmtNum(r.length) },
          { t: "Validados", v: `${fmtNum(val.length)} / ${fmtNum(r.length)}`, s: `${r.length ? Math.round((val.length / r.length) * 100) : 0}% de avance` },
          { t: "Conformes", v: fmtNum(conf.length) },
          { t: "Error de reabasto", v: fmtNum(difReab.length), s: "dif. ≥ 1 master pack", alerta: difReab.length > 0 },
          { t: "Error de picking", v: fmtNum(dif.length - difReab.length), s: "dif. < 1 master pack (no cuenta)" },
          { t: "% Cumplimiento reabasto", v: val.length ? `${(((val.length - difReab.length) / val.length) * 100).toFixed(2)}%` : "—", alerta: difReab.length > 0 },
          { t: "Unidades dif.", v: `${fmtNum(falt)} / +${fmtNum(sob)}`, s: "faltante / sobrante", alerta: falt < 0 },
        ]} />
        <details open className="group rounded-xl bg-tarjeta p-5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-semibold">Activos con diferencia ({dif.length})
            <span className="rounded-lg border border-borde px-3 py-1 text-xs font-semibold text-suave"><span className="group-open:hidden">Mostrar ▾</span><span className="hidden group-open:inline">Ocultar ▴</span></span></summary>
          <div className="mt-3">
          {!dif.length ? <p className="text-sm text-suave">{val.length ? "✓ Todos los validados están conformes." : "Aún no hay validaciones."}</p> : (
            <div className="overflow-x-auto"><table className="w-full min-w-[860px] text-sm">
              <thead className="text-left text-suave"><tr>{["Fecha", "Activo", "SKU", "Descripción", "Reabasteció", "Turno", "WMS", "Físico", "Dif.", "Master", "Atribuible a", "Observación", "Auditor"].map((h) => <th key={h} className="border-b border-borde px-2 py-2 font-medium">{h}</th>)}</tr></thead>
              <tbody>{dif.sort((a, b) => Number(a.diferencia) - Number(b.diferencia)).map((x) => (
                <tr key={x.id} className="border-b border-borde">
                  <td className="whitespace-nowrap px-2 py-2">{fmtFecha(x.fecha + "T12:00:00-05:00")}</td><td className="px-2 py-2 font-mono text-xs">{x.ubicacion}</td>
                  <td className="px-2 py-2">{x.cod_alternat}</td><td className="max-w-56 truncate px-2 py-2">{x.descripcion}</td><td className="px-2 py-2">{x.usuario_reabasto}</td><td className="whitespace-nowrap px-2 py-2">{x.turno ?? "—"}{x.hora_reabasto ? <span className="block text-xs text-suave">{new Date(x.hora_reabasto).toLocaleTimeString("es-PE", { timeZone: "America/Lima", hour: "2-digit", minute: "2-digit" })}</span> : null}</td>
                  <td className="px-2 py-2 tabular-nums">{x.cant_sistema}</td><td className="px-2 py-2 tabular-nums">{x.cant_fisica}</td>
                  <td className={`px-2 py-2 font-bold tabular-nums ${Number(x.diferencia) < 0 ? "text-marca" : "text-blue-700"}`}>{Number(x.diferencia) > 0 ? "+" : ""}{x.diferencia}</td>
                  <td className="px-2 py-2 tabular-nums">{x.caja > 1 ? x.caja : "—"}</td>
                  <td className="px-2 py-2"><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${x.picking ? "bg-blue-100 text-blue-800" : "bg-orange-100 text-orange-800"}`}>{x.picking ? "Picking" : "Reabasto"}</span></td>
                  <td className="max-w-64 px-2 py-2 text-xs">{x.observacion ?? "—"}</td><td className="px-2 py-2">{x.auditor_asignado}</td>
                </tr>))}</tbody></table></div>)}
        </div>
        </details>
        <div className="grid gap-4 lg:grid-cols-2">
          <Barras titulo="Errores de reabasto por usuario" datos={agrupar(difReab, (x) => x.usuario_reabasto).slice(0, 12)} />
          <Barras titulo="Avance por auditor (%)" datos={avance} fmt={(n) => `${n}%`} />
          <Barras titulo="Diferencias por área" datos={agrupar(dif, (x) => x.area)} />
          <Barras titulo="Activos por turno de reabasto" datos={agrupar(r, (x) => x.turno)} />
        </div>
      </>)}
    </div>
  );
}
