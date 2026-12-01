import { createClient } from "@/lib/supabase/server";
import { obtenerPermisos } from "@/lib/permisos";
import { fmtNum, fmtSoles } from "@/lib/formato";
import { Barras } from "@/components/Graficos";
import { CargarVas } from "./Cargar";

export const dynamic = "force-dynamic";
type Ag = { k: string; inc: number; bansas: number; und: number; valor: number };
type D = { rango: { min: string | null; max: string | null }; areas: string[] | null;
  kpi: { inc: number; bansas: number; falt: number; sobr: number; und: number; valor: number; vfalt: number; sin_costo: number; pickers: number };
  pickers: (Ag & { u: string | null; falt: number | null; sobr: number | null; areas: string | null })[] | null; por_area: Ag[] | null;
  por_dia: { d: string; inc: number; und: number; valor: number }[] | null; skus: { k: string; d: string; inc: number; und: number; valor: number }[] | null };

export default async function Vas({ searchParams }: { searchParams: Promise<{ desde?: string; hasta?: string; area?: string }> }) {
  const sp = await searchParams;
  const s = await createClient();
  const { nivel } = await obtenerPermisos();
  const { data: r0 } = await s.rpc("vas_dash", { p_desde: "1900-01-01", p_hasta: "1900-01-01", p_area: null });
  const rango = (r0 as D | null)?.rango ?? { min: null, max: null };
  const hasta = sp.hasta ?? rango.max ?? new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });
  const desde = sp.desde ?? (rango.max ? `${rango.max.slice(0, 8)}01` : hasta);
  const { data } = await s.rpc("vas_dash", { p_desde: desde, p_hasta: hasta, p_area: sp.area || null });
  const d = data as D | null;
  const k = d?.kpi;
  const N = (x: unknown) => Number(x ?? 0);
  const inp = "h-10 rounded-lg border border-borde bg-tarjeta px-2 text-sm text-texto";
  const th = "bg-grafito px-2 py-2 font-semibold text-white whitespace-nowrap";
  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-sm text-suave">Control de inventario</p><h1 className="text-2xl font-extrabold">VAS · incidencias de picking</h1>
          <p className="text-sm text-suave">Diferencia = cantidad de auditoría − cantidad actual (negativo = faltante). Valorizada a costo unitario del maestro.</p></div>
        <form className="flex flex-wrap items-end gap-2">
          <label className="flex flex-col gap-1 text-xs text-suave">Desde<input type="date" name="desde" defaultValue={desde} className={inp} /></label>
          <label className="flex flex-col gap-1 text-xs text-suave">Hasta<input type="date" name="hasta" defaultValue={hasta} className={inp} /></label>
          <label className="flex flex-col gap-1 text-xs text-suave">Área<select name="area" defaultValue={sp.area ?? ""} className={inp}><option value="">Todas</option>{(d?.areas ?? []).sort().map((a) => <option key={a}>{a}</option>)}</select></label>
          <button className="h-10 rounded-lg bg-marca px-4 text-sm font-semibold text-white">Ver</button>
        </form>
      </header>
      {(nivel("/inventario/vas") === "editar" || nivel("/cargas") === "editar") && <CargarVas />}
      {!k?.inc ? <p className="rounded-xl bg-tarjeta p-6 text-sm text-suave">Sin incidencias VAS en el periodo.</p> : (<>
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {[["Incidencias", fmtNum(N(k.inc)), `${fmtNum(N(k.pickers))} pickers`, ""], ["Bansas con diferencia", fmtNum(N(k.bansas)), "LPN distintas", ""],
            ["Unidades con diferencia", fmtNum(N(k.und)), `${fmtNum(N(k.falt))} faltante · +${fmtNum(N(k.sobr))} sobrante`, ""],
            ["Valor de la diferencia", fmtSoles(N(k.valor)), "faltante + sobrante", "text-marca"], ["Valor faltante", fmtSoles(N(k.vfalt)), "unidades de menos", "text-marca"],
            ["Sin costo en maestro", fmtNum(N(k.sin_costo)), "no se valorizan", N(k.sin_costo) ? "text-amber-600" : ""]].map(([a, b, c, col]) => (
            <div key={a} className="rounded-xl bg-tarjeta p-4"><p className="text-xs text-suave">{a}</p><p className={`mt-1 text-xl font-bold tabular-nums ${col}`}>{b}</p><p className="text-xs text-suave">{c}</p></div>))}
        </section>
        <section className="rounded-xl bg-tarjeta p-5">
          <h2 className="mb-3 font-semibold text-marca">Incidencias por picker <span className="text-xs font-normal text-suave">· ordenado por valor</span></h2>
          <div className="max-h-[560px] overflow-auto"><table className="w-full min-w-[820px] text-sm tabular-nums">
            <thead className="sticky top-0"><tr>{["#", "Picker", "Áreas", "Incidencias", "Bansas", "Und. dif.", "Faltante", "Sobrante", "Valor S/"].map((h, i) => <th key={h} className={`${th} ${i < 3 ? "text-left" : "text-right"}`}>{h}</th>)}</tr></thead>
            <tbody>{(d?.pickers ?? []).map((x, i) => (
              <tr key={(x.u ?? "") + x.k} className="border-b border-borde text-right"><td className="px-2 py-1.5 text-left text-suave">{i + 1}</td>
                <td className="px-2 py-1.5 text-left"><b>{x.k}</b>{x.u && x.u !== x.k && x.u !== "wms_api" && <span className="block font-mono text-[10px] text-suave">{x.u}</span>}</td>
                <td className="max-w-48 truncate px-2 py-1.5 text-left text-xs text-suave">{x.areas}</td>
                <td className="px-2 py-1.5">{fmtNum(N(x.inc))}</td><td className="px-2 py-1.5">{fmtNum(N(x.bansas))}</td><td className="px-2 py-1.5 font-semibold">{fmtNum(N(x.und))}</td>
                <td className="px-2 py-1.5 text-marca">{fmtNum(N(x.falt))}</td><td className="px-2 py-1.5 text-blue-700">{x.sobr ? `+${fmtNum(N(x.sobr))}` : "0"}</td>
                <td className="px-2 py-1.5 font-bold">{fmtSoles(N(x.valor))}</td></tr>))}</tbody>
          </table></div>
        </section>
        <div className="grid gap-4 lg:grid-cols-2">
          <Barras titulo="Valor de la diferencia por área (S/)" fmt={fmtSoles} datos={(d?.por_area ?? []).map((x) => [x.k, N(x.valor)] as [string, number])} />
          <Barras titulo="Incidencias por área" datos={(d?.por_area ?? []).map((x) => [x.k, N(x.inc)] as [string, number])} />
        </div>
        {(d?.por_dia?.length ?? 0) > 1 && <div className="grid gap-4 lg:grid-cols-2">
          <Barras titulo="Incidencias por día" datos={(d?.por_dia ?? []).map((x) => [`${x.d.slice(8)}/${x.d.slice(5, 7)}`, N(x.inc)] as [string, number])} />
          <Barras titulo="Valor de la diferencia por día (S/)" fmt={fmtSoles} datos={(d?.por_dia ?? []).map((x) => [`${x.d.slice(8)}/${x.d.slice(5, 7)}`, N(x.valor)] as [string, number])} /></div>}
        <section className="rounded-xl bg-tarjeta p-5">
          <h2 className="mb-3 font-semibold text-marca">SKU con más valor en diferencia</h2>
          <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-sm tabular-nums">
            <thead><tr>{["SKU", "Descripción", "Incidencias", "Und.", "Valor S/"].map((h, i) => <th key={h} className={`${th} ${i < 2 ? "text-left" : "text-right"}`}>{h}</th>)}</tr></thead>
            <tbody>{(d?.skus ?? []).map((x) => <tr key={x.k} className="border-b border-borde text-right"><td className="px-2 py-1.5 text-left">{x.k}</td><td className="max-w-72 truncate px-2 py-1.5 text-left">{x.d}</td>
              <td className="px-2 py-1.5">{fmtNum(N(x.inc))}</td><td className="px-2 py-1.5">{fmtNum(N(x.und))}</td><td className="px-2 py-1.5 font-bold">{fmtSoles(N(x.valor))}</td></tr>)}</tbody>
          </table></div>
        </section>
      </>)}
    </div>
  );
}
