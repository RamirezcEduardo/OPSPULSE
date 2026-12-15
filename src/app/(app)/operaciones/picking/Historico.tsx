import { createClient } from "@/lib/supabase/server";
import { fmtNum } from "@/lib/formato";

type Sem = { s: string; a: string; dias: number; l: number; ld: number; lha: number | null; pk: number | null; lhp: number | null; lact?: number | null; tarde: number | null };
type H = { opciones: { meses: string[] | null; areas: string[] | null };
  kpi: { dias: number; lineas: number; lpn: number; tarde: number; madrugada: number; pickers: number; sin_empacar: number };
  semana: Sem[] | null; dia: { d: string; l: number; t: number | null }[] | null; hora: { h: number; l: number }[] | null;
  pick: { k: string; n: string; a: string; dias: number; l: number; hs: number; lhp: number; lact: number }[] | null };
const MES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Set", "Oct", "Nov", "Dic"];
const nomMes = (m: string) => `${MES[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`;
const ddmm = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;
const finSem = (d: string) => { const x = new Date(d + "T12:00:00Z"); x.setUTCDate(x.getUTCDate() + 5); return x.toISOString().slice(0, 10); };
const N = (x: unknown) => Number(x ?? 0);
const hh = (h: number) => (h >= 24 ? `${String(h - 24).padStart(2, "0")}:00 (+1)` : `${String(h).padStart(2, "0")}:00`);

/** Productividad histórica desde el resumen anual (día × área × hora × picker). */
export async function Historico({ mes, area }: { mes?: string; area?: string }) {
  const s = await createClient();
  const { data: d0 } = await s.rpc("picking_hist_dash", { p_mes: "0000-00", p_area: null });
  const meses = (d0 as H | null)?.opciones?.meses ?? [];
  if (!meses.length) return <p className="rounded-xl bg-tarjeta p-6 text-sm text-suave">Aún no hay historial cargado.</p>;
  const m = mes === "todo" ? null : mes ?? meses[0];
  const { data } = await s.rpc("picking_hist_dash", { p_mes: m, p_area: area || null });
  const d = data as H | null;
  const k = d?.kpi;
  const th = "bg-grafito px-2 py-2 font-semibold text-white whitespace-nowrap";
  const td = "border-t border-borde px-2 py-1.5 tabular-nums";
  const inp = "h-9 rounded-lg border border-borde bg-tarjeta px-2 text-sm text-texto";
  const sems = [...new Set((d?.semana ?? []).map((x) => x.s))];
  const areas = [...new Set((d?.semana ?? []).map((x) => x.a))].sort();
  const cel = (s: string, a: string) => (d?.semana ?? []).find((x) => x.s === s && x.a === a);
  const hmax = Math.max(1, ...(d?.hora ?? []).map((x) => N(x.l)));
  return (
    <div className="flex flex-col gap-5">
      <form className="flex flex-wrap items-end gap-2 text-sm">
        <input type="hidden" name="hoja" value="hist" />
        <label className="flex flex-col gap-1">Mes<select name="mes" defaultValue={m ?? "todo"} className={inp}>{meses.map((x) => <option key={x} value={x}>{nomMes(x)}</option>)}<option value="todo">Todo el año</option></select></label>
        <label className="flex flex-col gap-1">Área<select name="harea" defaultValue={area ?? ""} className={inp}><option value="">Todas</option>{(d?.opciones.areas ?? []).map((a) => <option key={a}>{a}</option>)}</select></label>
        <button className="h-9 rounded-lg bg-marca px-4 font-semibold text-white">Ver</button>
        <span className="text-xs text-suave">Fecha = FECHA ASIG del documento. Productividad por picker = líneas ÷ (días trabajados × 8 h de turno), sin KiSoft. Ritmo del área = líneas ÷ horas con empaque.</span>
      </form>
      {k && <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {[["Días con picking", fmtNum(N(k.dias))], ["Líneas empacadas", fmtNum(N(k.lineas))], ["Promedio por día", fmtNum(Math.round(N(k.lineas) / Math.max(1, N(k.dias))))],
          ["Después de 21:00", `${fmtNum(N(k.tarde))} (${((N(k.tarde) / Math.max(1, N(k.lineas))) * 100).toFixed(2)}%)`], ["Después de medianoche", fmtNum(N(k.madrugada))], ["Pickers", fmtNum(N(k.pickers))]].map(([t, v]) => (
          <div key={t} className="rounded-xl bg-tarjeta p-4"><p className="text-xs text-suave">{t}</p><p className="mt-1 text-xl font-bold">{v}</p></div>))}
      </div>}
      <section className="rounded-xl bg-tarjeta p-5">
        <h2 className="mb-3 font-semibold">Productividad semanal por área <span className="text-sm font-normal text-suave">· lín/h por picker en turno de 8 h (ritmo del área)</span></h2>
        <div className="overflow-x-auto"><table className="w-full text-sm">
          <thead><tr><th className={`${th} text-left`}>Semana</th>{areas.map((a) => <th key={a} className={`${th} text-right`}>{a}</th>)}</tr></thead>
          <tbody>{sems.map((s) => <tr key={s}><td className={`${td} whitespace-nowrap font-medium`}>{ddmm(s)}–{ddmm(finSem(s))}</td>{areas.map((a) => { const c = cel(s, a); return (
            <td key={a} className={`${td} text-right`}>{!c ? "—" : <><b>{c.lhp != null ? N(c.lhp).toFixed(1) : "auto"}</b> <span className="text-xs text-suave">({fmtNum(N(c.lha))})</span><span className="block text-[11px] text-suave">{fmtNum(N(c.ld))} lín/día</span></>}</td>); })}</tr>)}</tbody>
        </table></div>
      </section>
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-xl bg-tarjeta p-5">
          <h2 className="mb-3 font-semibold">Curva por hora <span className="text-sm font-normal text-suave">· líneas promedio por día</span></h2>
          <div className="flex flex-col gap-1 text-xs">{(d?.hora ?? []).map((x) => (
            <div key={x.h} className="grid grid-cols-[86px_1fr_64px] items-center gap-2"><span className={x.h >= 21 ? "font-semibold text-marca" : "text-suave"}>{hh(x.h)}</span>
              <span className="h-3 rounded bg-fondo"><i className={`block h-3 rounded ${x.h >= 21 ? "bg-marca" : "bg-grafito dark:bg-slate-400"}`} style={{ width: `${(N(x.l) / hmax) * 100}%` }} /></span><span className="text-right tabular-nums">{fmtNum(N(x.l))}</span></div>))}</div>
          <p className="mt-2 text-xs text-suave">En naranja, lo empacado desde las 21:00 (cierre).</p>
        </section>
        <section className="rounded-xl bg-tarjeta p-5">
          <h2 className="mb-3 font-semibold">Pickers <span className="text-sm font-normal text-suave">· turno de 8 h · mínimo 2 días</span></h2>
          <div className="max-h-[520px] overflow-auto"><table className="w-full text-sm">
            <thead className="sticky top-0"><tr>{["Picker", "Área", "Días", "Líneas", "Lín/h activa", "Lín/h (8 h)"].map((h, i) => <th key={h} className={`${th} ${i > 1 ? "text-right" : "text-left"}`}>{h}</th>)}</tr></thead>
            <tbody>{(d?.pick ?? []).map((x) => <tr key={x.k}><td className={td}>{x.n ? <>{x.n} <span className="text-xs text-suave">· {x.k}</span></> : x.k}</td><td className={`${td} text-xs text-suave`}>{x.a}</td>
              <td className={`${td} text-right`}>{fmtNum(N(x.dias))}</td><td className={`${td} text-right`}>{fmtNum(N(x.l))}</td><td className={`${td} text-right text-suave`}>{N(x.lact).toFixed(1)}</td><td className={`${td} text-right font-semibold`}>{N(x.lhp).toFixed(1)}</td></tr>)}</tbody></table></div>
        </section>
      </div>
      <section className="rounded-xl bg-tarjeta p-5">
        <h2 className="mb-3 font-semibold">Líneas por día</h2>
        <div className="flex h-40 items-end gap-0.5">{(() => { const D = d?.dia ?? [], mx = Math.max(1, ...D.map((x) => N(x.l))); return D.map((x) => (
          <span key={x.d} title={`${ddmm(x.d)}: ${fmtNum(N(x.l))} líneas · ${fmtNum(N(x.t))} después de 21:00`} className="flex flex-1 flex-col justify-end" style={{ height: "100%" }}>
            <i className="block bg-marca" style={{ height: `${(N(x.t) / mx) * 100}%` }} /><i className="block bg-grafito dark:bg-slate-400" style={{ height: `${((N(x.l) - N(x.t)) / mx) * 100}%` }} /></span>)); })()}</div>
        <p className="mt-2 text-xs text-suave">Gris: hasta las 21:00 · Naranja: después de las 21:00. Pasa el mouse sobre una barra para ver el día.</p>
      </section>
    </div>
  );
}
