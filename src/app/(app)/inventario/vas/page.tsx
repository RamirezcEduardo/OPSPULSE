import { createClient } from "@/lib/supabase/server";
import { obtenerPermisos } from "@/lib/permisos";
import { fmtNum, fmtSoles } from "@/lib/formato";
import { Lineas } from "@/components/Lineas";
import { CargarVasLinea } from "./CargarLinea";

export const dynamic = "force-dynamic";
const META = 99.5;
type R = { k: string; l: number; e: number; b?: number; be?: number; a?: string; s?: string; kis?: boolean };
type D = { opciones: { meses: string[] | null; areas: string[] | null };
  kpi: { lineas: number; errores: number; bansas: number; bansas_err: number; und: number; valor: number; desde: string | null; hasta: string | null };
  dia: { d: string; l: number; e: number; kl: number; ke: number }[] | null; pick: R[] | null; area: R[] | null; sub: R[] | null; ubi: R[] | null; aud: R[] | null;
  det: { nro_lpn: string; pk: string; sub_area: string | null; ubicacion: string | null; cod_alternat: string; descripcion: string | null; cant_auditoria: number; cant_sistema: number; valor: number | null; f: string; auditor: string | null }[] | null };

const ef = (l: number, e: number) => (l ? ((l - e) / l) * 100 : 100);
const pct = (x: number) => `${x.toFixed(2)}%`;
const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "set", "oct", "nov", "dic"];
const nomMes = (m: string) => `${MES[Number(m.slice(5)) - 1]} ${m.slice(0, 4)}`;

export default async function VasEficiencia({ searchParams }: { searchParams: Promise<{ mes?: string; area?: string }> }) {
  const sp = await searchParams;
  const s = await createClient();
  const { nivel } = await obtenerPermisos();
  const { data: d0 } = await s.rpc("vas_eficiencia", { p_mes: null, p_area: null });
  const meses = (d0 as D | null)?.opciones.meses ?? [];
  const mes = sp.mes === "todos" ? null : sp.mes ?? meses[0] ?? null;
  const area = sp.area || null;
  const { data } = await s.rpc("vas_eficiencia", { p_mes: mes, p_area: area });
  const d = data as D | null;
  const k = d?.kpi;
  const N = Number;
  const inp = "h-10 rounded-lg border border-borde bg-tarjeta px-2 text-sm text-texto";
  const th = "bg-grafito px-2 py-2 font-semibold text-white whitespace-nowrap";
  const td = "border-t border-borde px-2 py-1.5";
  const eLin = ef(N(k?.lineas ?? 0), N(k?.errores ?? 0)), eBan = ef(N(k?.bansas ?? 0), N(k?.bansas_err ?? 0));
  const kis = (d?.pick ?? []).find((p) => p.k.startsWith("KiSoft"));
  const col = (x: number) => (x >= META ? "text-green-700 dark:text-green-400" : x >= 98 ? "text-amber-600" : "text-marca");
  const Tabla = ({ t, filas, ban = false, extra }: { t: string; filas: R[]; ban?: boolean; extra?: (r: R) => React.ReactNode }) => (
    <section className="rounded-xl bg-tarjeta p-5"><h2 className="mb-3 font-semibold">{t}</h2>
      {!filas.length ? <p className="text-sm text-suave">Sin datos.</p> : <div className="max-h-[420px] overflow-auto"><table className="w-full text-sm">
        <thead className="sticky top-0"><tr><th className={`${th} text-left`}>Nombre</th>{extra && <th className={`${th} text-left`}>Detalle</th>}<th className={th}>Líneas</th><th className={th}>Errores</th><th className={th}>Efic. línea</th>{ban && <><th className={th}>Bansas</th><th className={th}>Efic. bansa</th></>}</tr></thead>
        <tbody>{filas.map((r) => { const e = ef(N(r.l), N(r.e)); return (
          <tr key={r.k}><td className={`${td} font-medium`}>{r.k}</td>{extra && <td className={`${td} text-suave`}>{extra(r)}</td>}<td className={`${td} text-right`}>{fmtNum(r.l)}</td><td className={`${td} text-right`}>{fmtNum(r.e)}</td>
            <td className={`${td} text-right font-semibold ${col(e)}`}>{pct(e)}</td>{ban && <><td className={`${td} text-right`}>{fmtNum(r.b ?? 0)}</td><td className={`${td} text-right ${col(ef(N(r.b ?? 0), N(r.be ?? 0)))}`}>{pct(ef(N(r.b ?? 0), N(r.be ?? 0)))}</td></>}</tr>); })}</tbody></table></div>}
    </section>);
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-bold">VAS · eficiencia de auditoría</h1>
          <p className="text-sm text-suave">Todas las líneas auditadas del WMS. Error = cantidad auditada distinta a la del sistema. «KiSoft (Knapp)» = usuario wms_api. Meta {META}%.</p></div>
        <form className="flex flex-wrap items-end gap-2 text-sm">
          <label className="flex flex-col gap-1">Mes<select name="mes" defaultValue={mes ?? "todos"} className={inp}>{meses.map((m) => <option key={m} value={m}>{nomMes(m)}</option>)}<option value="todos">Todos</option></select></label>
          <label className="flex flex-col gap-1">Área<select name="area" defaultValue={area ?? ""} className={inp}><option value="">Todas</option>{(d?.opciones.areas ?? []).map((a) => <option key={a}>{a}</option>)}</select></label>
          <button className="h-10 rounded-lg bg-marca px-4 font-semibold text-white">Filtrar</button>
        </form>
      </div>
      {nivel("/inventario/vas") === "editar" && <CargarVasLinea />}
      {!k?.lineas ? <p className="rounded-xl bg-tarjeta p-5 text-sm text-suave">Aún no hay líneas cargadas para este filtro.</p> : <>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
          {[["Eficiencia por línea", pct(eLin), col(eLin)], ["Eficiencia por bansa", pct(eBan), col(eBan)], ["Líneas auditadas", fmtNum(k.lineas), ""], ["Líneas con error", fmtNum(k.errores), "text-marca"],
            ["Bansas", `${fmtNum(k.bansas)} (${fmtNum(k.bansas_err)} con error)`, ""], ["Unidades en diferencia", fmtNum(k.und), ""], ["Valor diferencias", fmtSoles(N(k.valor)), ""]].map(([t, v, c]) => (
            <div key={t} className="rounded-xl bg-tarjeta p-4"><p className="text-xs text-suave">{t}</p><p className={`mt-1 text-xl font-bold ${c}`}>{v}</p></div>))}
        </div>
        <p className="-mt-2 text-xs text-suave">Periodo con datos: {k.desde?.split("-").reverse().join("/")} al {k.hasta?.split("-").reverse().join("/")}</p>
        <Lineas titulo="Eficiencia diaria por línea" min={95} etiquetas series={["Total", "KiSoft (Knapp)", "Meta"]}
          datos={(d?.dia ?? []).map((x) => ({ x: x.d.slice(8) + "/" + x.d.slice(5, 7), Total: +ef(x.l, x.e).toFixed(2), "KiSoft (Knapp)": x.kl ? +ef(x.kl, x.ke).toFixed(2) : null, Meta: META }))} />
        {kis && <section className="rounded-xl border-l-4 border-marca bg-tarjeta p-5">
          <h2 className="font-semibold">KiSoft (Knapp)</h2>
          <p className="mt-1 text-sm">{fmtNum(kis.l)} líneas ({pct((kis.l / k.lineas) * 100)} del total) · {fmtNum(kis.e)} errores ({pct(k.errores ? (kis.e / k.errores) * 100 : 0)} de los errores) · eficiencia <b className={col(ef(kis.l, kis.e))}>{pct(ef(kis.l, kis.e))}</b></p>
        </section>}
        <div className="grid gap-5 xl:grid-cols-2">
          <Tabla t="Por picker" filas={d?.pick ?? []} ban extra={(r) => r.a} />
          <Tabla t="Por área" filas={d?.area ?? []} ban />
          <Tabla t="Sub-zonas con errores" filas={d?.sub ?? []} extra={(r) => (r.kis ? "KiSoft" : "")} />
          <Tabla t="Top 15 ubicaciones con errores" filas={d?.ubi ?? []} extra={(r) => r.s} />
          <Tabla t="Por auditor" filas={d?.aud ?? []} ban />
        </div>
        <section className="rounded-xl bg-tarjeta p-5"><h2 className="mb-3 font-semibold">Detalle de errores {(d?.det?.length ?? 0) >= 300 && <span className="text-sm font-normal text-suave">(últimos 300)</span>}</h2>
          <div className="max-h-[520px] overflow-auto"><table className="w-full text-sm"><thead className="sticky top-0"><tr>{["Fecha", "LPN", "Picker", "Sub-zona", "Ubicación", "SKU", "Descripción", "Auditado", "Sistema", "Dif.", "Valor S/", "Auditor"].map((h) => <th key={h} className={`${th} text-left`}>{h}</th>)}</tr></thead>
            <tbody>{(d?.det ?? []).map((x, i) => <tr key={i}><td className={`${td} whitespace-nowrap`}>{new Date(x.f).toLocaleString("es-PE", { timeZone: "America/Lima", dateStyle: "short", timeStyle: "short" })}</td><td className={td}>{x.nro_lpn}</td><td className={td}>{x.pk}</td><td className={td}>{x.sub_area}</td><td className={td}>{x.ubicacion}</td><td className={td}>{x.cod_alternat}</td><td className={`${td} max-w-[220px] truncate`}>{x.descripcion}</td>
              <td className={`${td} text-right`}>{fmtNum(x.cant_auditoria)}</td><td className={`${td} text-right`}>{fmtNum(x.cant_sistema)}</td><td className={`${td} text-right font-semibold`}>{fmtNum(x.cant_sistema - x.cant_auditoria)}</td><td className={`${td} text-right`}>{x.valor == null ? "—" : fmtSoles(N(x.valor))}</td><td className={td}>{x.auditor}</td></tr>)}</tbody></table></div>
        </section>
      </>}
    </div>
  );
}
