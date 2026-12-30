import { Historico } from "./Historico";
import { CargarHistorial } from "./CargarHistorial";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { obtenerPermisos } from "@/lib/permisos";
import { fmtNum } from "@/lib/formato";
import { CargarPicking } from "./Cargar";

export const dynamic = "force-dynamic";
type D = { dias: string[] | null; dia: string | null; actualizado: string | null; corte: string | null; fin_area?: Record<string, string> | null;
  clusters: { k: string; asig: number; emp: number | null; lpn: number }[] | null;
  matriz: { a: string; k: string; asig: number; emp: number | null }[] | null;
  subzonas: { a: string; s: string; asig: number; emp: number | null; comp: number; proc: number }[] | null;
  area_hora: { a: string; h: number; l: number }[] | null;
  pickers: { a: string; u: string; n: string; l: number; b: number; hs: number; hh: Record<string, number> }[] | null;
  incompletas: { lpn: string; a: string; s: string; k: string; e: string; l: number; asig: number; emp: number; falta: number; picker: string | null; hora: string | null }[] | null };

const META = 120;
const pc = (e: number, a: number) => (a ? (e / a) * 100 : 0);
const sem = (p: number) => (p >= 70 ? "#16a34a" : p >= 30 ? "#f59e0b" : "#dc2626");
const semM = (v: number) => (v >= META ? "#16a34a" : v >= META * 0.66 ? "#f59e0b" : "#dc2626");
const N = (x: unknown) => Number(x ?? 0);
const hhmm = (h: number) => { const H = Math.floor(h), m = Math.round((h - H) * 60); return `${String(H % 24).padStart(2, "0")}:${String(m).padStart(2, "0")}${H >= 24 ? " (+1 día)" : ""}`; };

function Gauge({ t, a, e, lpn, total, href, on }: { t: string; a: number; e: number; lpn: number; total?: boolean; href?: string; on?: boolean }) {
  const p = pc(e, a), A = Math.PI * Math.min(1, p / 100), x = 90 - 70 * Math.cos(A), y = 90 - 70 * Math.sin(A);
  const body = (
    <>
      <b className="block text-sm">{t}</b>
      <svg viewBox="0 0 180 104" className="mx-auto w-full max-w-[170px]">
        <path d="M20 90 A70 70 0 0 1 160 90" fill="none" stroke="currentColor" strokeOpacity=".12" strokeWidth="18" />
        {p > 0 && <path d={`M20 90 A70 70 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}`} fill="none" stroke={total ? "#e86c00" : sem(p)} strokeWidth="18" />}
        <text x="90" y="86" textAnchor="middle" fontSize="24" fontWeight="800" fill="currentColor">{p.toFixed(2)}%</text>
      </svg>
      <div className="flex justify-between text-xs text-suave tabular-nums"><span>Asig. <b className="text-texto">{fmtNum(a)}</b></span><span>Empac. <b className="text-texto">{fmtNum(e)}</b></span></div>
      <div className="flex justify-between text-xs text-suave tabular-nums"><span>Pend. <b className="text-texto">{fmtNum(a - e)}</b></span><span>Bultos <b className="text-texto">{fmtNum(lpn)}</b></span></div>
    </>);
  const cls = `rounded-xl border p-3 text-center ${total ? "border-2 border-marca" : on ? "border-marca ring-2 ring-marca" : "border-borde"}`;
  return href ? <Link href={href} scroll={false} className={cls}>{body}</Link> : <div className={cls}>{body}</div>;
}
const Pill = ({ e, a }: { e: number; a: number }) => (a ? <span className="inline-block min-w-[52px] rounded px-1.5 py-0.5 text-center font-bold text-white" style={{ background: sem(pc(e, a)) }}>{pc(e, a).toFixed(2)}%</span> : null);

const CIERRE = 21; // hora fija de cierre del día
export default async function Picking({ searchParams }: { searchParams: Promise<{ hoja?: string; area?: string; dia?: string; cluster?: string; mes?: string; harea?: string }> }) {
  const sp = await searchParams;
  const s = await createClient();
  const { nivel, rol } = await obtenerPermisos();
  const { data } = await s.rpc("picking_dash", { p_dia: sp.dia || null, p_cluster: sp.cluster || null });
  const d = data as D | null;
  const prod = sp.hoja === "prod";
  const qs = (o: Record<string, string | undefined>) => {
    const u = new URLSearchParams(); const m = { hoja: sp.hoja, area: sp.area, cluster: sp.cluster, dia: sp.dia, ...o };
    Object.entries(m).forEach(([k, v]) => v && u.set(k, v)); return `?${u}`;
  };
  const cl = (d?.clusters ?? []).map((c) => ({ k: c.k, a: N(c.asig), e: N(c.emp), lpn: N(c.lpn) }));
  const T = cl.reduce((t, c) => ({ a: t.a + c.a, e: t.e + c.e, lpn: t.lpn + c.lpn }), { a: 0, e: 0, lpn: 0 });
  const M = (d?.matriz ?? []).map((x) => ({ a: x.a, k: x.k, asig: N(x.asig), emp: N(x.emp) }));
  const areas = [...new Set(M.map((x) => x.a))].sort();
  const ks = cl.map((c) => c.k);
  const AH = (d?.area_hora ?? []).map((x) => ({ a: x.a, h: N(x.h), l: N(x.l) }));
  const horas = [...new Set(AH.map((x) => x.h))].sort((a, b) => a - b);
  const corte = d?.corte ? new Date(d.corte + "Z") : null;
  const hCorte = corte ? corte.getUTCHours() + corte.getUTCMinutes() / 60 : 0;
  const tab = (h: string | undefined, l: string) => (
    <Link href={qs({ hoja: h })} scroll={false} className={`rounded-lg px-4 py-2 text-sm font-semibold ${(sp.hoja ?? "") === (h ?? "") ? "bg-marca text-white" : "text-suave hover:text-texto"}`}>{l}</Link>);
  const th = "bg-grafito px-2 py-1.5 font-semibold text-white whitespace-nowrap";
  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-sm text-suave">Seguimiento de operaciones</p><h1 className="text-2xl font-extrabold">Picking</h1>
          <p className="text-sm text-suave">Avance = líneas de bansas terminadas (Completed o Empacado) ÷ líneas asignadas</p></div>
        {corte && <p className="text-right text-xs text-suave">Hora último picking<br /><b className="text-base text-texto">{corte.toISOString().slice(8, 10)}/{corte.toISOString().slice(5, 7)} {corte.toISOString().slice(11, 16)}</b></p>}
      </header>
      {nivel("/cargas") === "editar" && <CargarPicking admin={rol === "admin"} />}
      {rol === "admin" && <CargarHistorial />}
      {!d?.dias?.length ? <p className="rounded-xl bg-tarjeta p-6 text-sm text-suave">Aún no llega data de picking.</p> : (<>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav className="inline-flex gap-1 rounded-xl bg-tarjeta p-1">{tab(undefined, "Avance del día")}{tab("prod", "Productividad")}{tab("hist", "Histórico")}{tab("inc", `Bansas incompletas${d.incompletas?.length ? ` (${d.incompletas.length})` : ""}`)}</nav>
          {sp.hoja !== "hist" && <form className="flex flex-wrap items-center gap-2 text-sm">
            {sp.hoja && <input type="hidden" name="hoja" value={sp.hoja} />}{sp.area && <input type="hidden" name="area" value={sp.area} />}{sp.cluster && <input type="hidden" name="cluster" value={sp.cluster} />}
            <label className="flex items-center gap-2 text-suave">Día
              <select name="dia" defaultValue={d.dia ?? ""} className="h-8 rounded-lg border border-borde bg-tarjeta px-2 text-texto">{(d.dias ?? []).map((x, i) => <option key={x} value={i ? x : ""}>{x.slice(8)}/{x.slice(5, 7)}/{x.slice(0, 4)}{i ? "" : " · hoy"}</option>)}</select></label>
            <button className="h-8 rounded-lg bg-marca px-3 font-semibold text-white">Ver</button>
            {sp.cluster && <Link href={qs({ cluster: undefined })} scroll={false} className="rounded-md bg-marca/10 px-2 py-1 text-marca">{sp.cluster} ✕</Link>}
          </form>}
        </div>
        {sp.hoja === "hist" ? <Historico mes={sp.mes} area={sp.harea} /> : sp.hoja === "inc" ? (() => { const I = (d.incompletas ?? []).map((x) => ({ ...x, asig: N(x.asig), emp: N(x.emp), falta: N(x.falta), l: N(x.l) }));
          const porA = [...new Set(I.map((x) => x.a))].map((a) => { const xs = I.filter((x) => x.a === a); return { a, n: xs.length, falta: xs.reduce((t, x) => t + x.falta, 0) }; }).sort((p, q) => q.falta - p.falta);
          return (<section className="rounded-xl bg-tarjeta p-5">
            <h2 className="font-semibold">Análisis de bansas incompletas</h2>
            <p className="text-xs text-suave">Bansas con ESTADO2 = Empacado (recorrido terminado, cuentan al 100% en el avance) pero con menos unidades empacadas que asignadas.</p>
            <div className="mt-3 flex flex-wrap gap-2">{porA.map((x) => <span key={x.a} className="rounded-lg border border-borde px-3 py-1.5 text-sm"><b>{x.a}</b> · {x.n} bansas · <b className="text-marca">{fmtNum(x.falta)} und</b> sin empacar</span>)}</div>
            {!I.length ? <p className="mt-3 text-sm text-green-700">Sin bansas incompletas ✓</p> : (
              <div className="mt-3 max-h-[640px] overflow-auto"><table className="w-full min-w-[820px] text-[12.5px] tabular-nums">
                <thead className="sticky top-0"><tr>{["Bansa (LPN)", "Área", "Sub-zona", "Cluster", "Estado", "Picker", "Hora", "Líneas", "Und. asig.", "Und. empac.", "No empacado"].map((h, i) => <th key={h} className={`${th} ${i < 7 ? "text-left" : "text-right"}`}>{h}</th>)}</tr></thead>
                <tbody>{I.map((x) => (
                  <tr key={x.lpn} className="border-b border-borde"><td className="px-2 py-1 font-mono text-xs">{x.lpn}</td><td className="px-2 py-1">{x.a}</td><td className="px-2 py-1">{x.s}</td><td className="px-2 py-1">{x.k}</td>
                    <td className="px-2 py-1 text-xs">{x.e}</td><td className="px-2 py-1">{x.picker ?? "—"}</td><td className="px-2 py-1">{x.hora?.slice(11, 16) ?? "—"}</td>
                    <td className="px-2 py-1 text-right">{x.l}</td><td className="px-2 py-1 text-right">{fmtNum(x.asig)}</td><td className="px-2 py-1 text-right">{fmtNum(x.emp)}</td><td className="px-2 py-1 text-right font-bold text-marca">{fmtNum(x.falta)}</td></tr>))}</tbody>
              </table></div>)}
          </section>); })() : !prod ? (<>
          <section className="rounded-xl bg-tarjeta p-5">
            <h2 className="mb-3 font-semibold">Avance por cluster <span className="text-xs font-normal text-suave">· toca uno para filtrar el tablero</span></h2>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
              {cl.map((c) => <Gauge key={c.k} t={c.k} a={c.a} e={c.e} lpn={c.lpn} on={sp.cluster === c.k} href={qs({ cluster: sp.cluster === c.k ? undefined : c.k })} />)}
              <Gauge t="AVANCE TOTAL" a={T.a} e={T.e} lpn={T.lpn} total />
            </div>
            <p className="mt-2 flex gap-3 text-xs text-suave"><span>Verde ≥ 70%</span><span>Ámbar 30–69%</span><span>Rojo &lt; 30%</span></p>
          </section>
          <section className="rounded-xl bg-tarjeta p-5">
            <h2 className="mb-3 font-semibold">Asignación de líneas por cluster y área</h2>
            <div className="overflow-x-auto"><table className="w-full text-[12.5px] tabular-nums">
              <thead><tr><th rowSpan={2} className={`${th} text-left`}>Área</th>{[...ks, "Total"].map((k) => <th key={k} colSpan={4} className={`${th} border-l-2 border-tarjeta text-center`}>{k}</th>)}</tr>
                <tr>{[...ks, "Total"].map((k) => ["Asig.", "Empac.", "Pend.", "%"].map((h) => <th key={k + h} className={`${th} text-right`}>{h}</th>))}</tr></thead>
              <tbody>{[...areas, ""].map((a) => {
                const tot = a === "", vals = ks.map((k) => { const xs = M.filter((x) => x.k === k && (tot || x.a === a)); return [xs.reduce((t, x) => t + x.asig, 0), xs.reduce((t, x) => t + x.emp, 0)]; });
                const sa = vals.reduce((t, v) => t + v[0], 0), se = vals.reduce((t, v) => t + v[1], 0);
                return (<tr key={a || "T"} className={`border-b border-borde text-right ${tot ? "bg-grafito/10 font-bold" : ""}`}>
                  <td className="whitespace-nowrap px-2 py-1 text-left font-semibold">{tot ? "Total" : a}</td>
                  {[...vals, [sa, se]].flatMap(([va, ve], i) => [<td key={`${i}a`} className="border-l-2 border-borde px-2 py-1">{va ? fmtNum(va) : ""}</td>, <td key={`${i}e`} className="px-2 py-1">{va ? fmtNum(ve) : ""}</td>,
                    <td key={`${i}p`} className="px-2 py-1">{va ? fmtNum(va - ve) : ""}</td>, <td key={`${i}c`} className="px-1 py-1"><Pill e={ve} a={va} /></td>])}
                </tr>); })}</tbody>
            </table></div>
          </section>
          <div className="grid gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
            <section className="min-w-0 rounded-xl bg-tarjeta p-5">
              <h2 className="mb-3 font-semibold">Avance por hora · líneas empacadas por área</h2>
              {(() => { const mx = Math.max(1, ...AH.map((x) => x.l)); return (
                <div className="overflow-x-auto"><table className="w-full text-[12.5px] tabular-nums">
                  <thead><tr><th className={`${th} text-left`}>Área</th>{horas.map((h) => <th key={h} className={`${th} text-right`}>{h}–{h + 1}{h === Math.floor(hCorte) ? " ⏳" : ""}</th>)}<th className={`${th} text-right`}>Total</th></tr></thead>
                  <tbody>{[...areas, ""].map((a) => { const tot = a === ""; let t = 0; return (
                    <tr key={a || "T"} className={`border-b border-borde text-right ${tot ? "bg-grafito/10 font-bold" : ""}`}><td className="whitespace-nowrap px-2 py-1 text-left font-semibold">{tot ? "Total" : a}</td>
                      {horas.map((h) => { const v = AH.filter((x) => x.h === h && (tot || x.a === a)).reduce((s2, x) => s2 + x.l, 0); t += v; return (
                        <td key={h} className="px-2 py-1 font-semibold" style={!tot && v ? { background: `rgba(232,108,0,${0.12 + (0.75 * v) / mx})`, color: v / mx > 0.55 ? "white" : undefined } : undefined}>{v ? fmtNum(v) : ""}</td>); })}
                      <td className="px-2 py-1 font-bold">{fmtNum(t)}</td></tr>); })}</tbody>
                </table></div>); })()}
              <p className="mt-2 text-xs text-suave">Más intenso = más líneas. ⏳ = hora en curso (incompleta).</p>
            </section>
            <section className="rounded-xl bg-tarjeta p-5">
              <h2 className="mb-3 font-semibold">Avance general por área</h2>
              {areas.map((a) => { const xs = M.filter((x) => x.a === a), A = xs.reduce((t, x) => t + x.asig, 0), E = xs.reduce((t, x) => t + x.emp, 0), p = pc(E, A); return (
                <div key={a} className="my-2 grid grid-cols-[140px_1fr_56px] items-center gap-3 text-sm"><span><b>{a}</b><br /><span className="text-xs text-suave">{fmtNum(E)} / {fmtNum(A)}</span>{A - E > 0 ? <><br /><span className="text-xs font-semibold text-marca">{fmtNum(A - E)} lín. pendientes</span></> : <><br /><span className="text-xs font-semibold text-green-700 dark:text-green-400">Sin pendientes</span></>}</span>
                  <span className="h-3 overflow-hidden rounded bg-fondo"><i className="block h-full" style={{ width: `${p}%`, background: sem(p) }} /></span><b className="text-right">{p.toFixed(2)}%</b></div>); })}
            </section>
          </div>
          <section className="rounded-xl bg-tarjeta p-5">
            <h2 className="mb-1 font-semibold">Avance por sub-zona <span className="text-xs font-normal text-suave">· «en proceso» = bandejas que aún no están Completed</span></h2>
            <div className="mt-2 overflow-x-auto"><table className="w-full min-w-[680px] text-[12.5px] tabular-nums">
              <thead><tr>{["Área / sub-zona", "Lín. asig.", "Lín. empac.", "Avance", "Completadas", "En proceso (LPN)", "Lín. pendientes"].map((h, i) => <th key={h} className={`${th} ${i ? "text-right" : "text-left"}`}>{h}</th>)}</tr></thead>
              <tbody>{areas.map((a) => { const xs = (d.subzonas ?? []).filter((x) => x.a === a).map((x) => ({ s: x.s, asig: N(x.asig), emp: N(x.emp), comp: N(x.comp), proc: N(x.proc) })).sort((p, q) => q.proc - p.proc);
                const t = xs.reduce((r, x) => ({ asig: r.asig + x.asig, emp: r.emp + x.emp, comp: r.comp + x.comp, proc: r.proc + x.proc }), { asig: 0, emp: 0, comp: 0, proc: 0 });
                const fila = (k: string, x: typeof t, area: boolean) => (
                  <tr key={(area ? "A" : "") + a + k} className={`border-b border-borde text-right ${area ? "bg-grafito/10 font-bold" : ""}`}><td className={`whitespace-nowrap px-2 py-1 text-left ${area ? "" : "pl-6"}`}>{k}</td>
                    <td className="px-2 py-1">{fmtNum(x.asig)}</td><td className="px-2 py-1">{fmtNum(x.emp)}</td>
                    <td className="px-2 py-1"><span className="flex items-center justify-end gap-2"><i className="block h-2 w-24 overflow-hidden rounded bg-fondo"><i className="block h-full" style={{ width: `${pc(x.emp, x.asig)}%`, background: sem(pc(x.emp, x.asig)) }} /></i><span className="w-12">{pc(x.emp, x.asig).toFixed(2)}%</span></span></td>
                    <td className="px-2 py-1">{fmtNum(x.comp)}</td><td className={`px-2 py-1 font-bold ${x.proc ? "text-marca" : "text-green-700"}`}>{x.proc ? fmtNum(x.proc) : "✓ 0"}</td>
                    <td className={`px-2 py-1 ${x.asig - x.emp ? "font-semibold text-marca" : ""}`}>{fmtNum(x.asig - x.emp)}</td></tr>);
                return [fila(`${a} · ${xs.length} sub-zonas`, t, true), ...xs.map((x) => fila(x.s, x, false))]; })}</tbody>
            </table></div>
          </section>
        </>) : (() => {
          const P = (d.pickers ?? []).map((x) => ({ ...x, l: N(x.l), b: N(x.b), hs: N(x.hs) }));
          const info = areas.map((a) => {
            const xs = M.filter((x) => x.a === a), A = xs.reduce((t, x) => t + x.asig, 0), E = xs.reduce((t, x) => t + x.emp, 0);
            const hs = AH.filter((x) => x.a === a && x.h < Math.floor(hCorte)).sort((p, q) => p.h - q.h).slice(-2);
            const ritmo = hs.length ? hs.reduce((t, x) => t + x.l, 0) / hs.length : 0;
            const np = new Set(P.filter((x) => x.a === a && Object.keys(x.hh ?? {}).some((h) => hs.some((y) => y.h === Number(h)))).map((x) => x.u)).size;
            const pend = A - E;
            // Cierre fijo 21:00: líneas que quedarían si se mantiene el ritmo actual y ritmo necesario para cerrar
            const resta = Math.max(0, CIERRE - hCorte), quedan = Math.max(0, Math.round(pend - ritmo * resta)), necesario = resta > 0 ? pend / resta : null;
            return { a, A, E, p: pc(E, A), ritmo, np, pend, quedan, necesario, fin: d.fin_area?.[a] ? String(d.fin_area[a]).slice(11, 16) : null, cierre: pend <= 0 ? "Cerrado" : ritmo ? hhmm(hCorte + pend / ritmo) : "Sin ritmo", auto: !P.some((x) => x.a === a) };
          });
          const sel = info.find((x) => x.a === sp.area) ?? info.find((x) => !x.auto) ?? info[0];
          const ps = P.filter((x) => x.a === sel?.a).map((x) => ({ ...x, lph: x.hs > 0.25 ? x.l / x.hs : null })).sort((p, q) => (q.lph ?? -1) - (p.lph ?? -1));
          const hsP = [...new Set(ps.flatMap((x) => Object.keys(x.hh ?? {}).map(Number)))].sort((a, b) => a - b);
          const conL = ps.filter((x) => x.lph != null), prom = conL.length ? conL.reduce((t, x) => t + (x.lph ?? 0), 0) / conL.length : 0;
          return (<>
            <section className="rounded-xl bg-tarjeta p-5">
              <h2 className="font-semibold">Productividad por área y cierre estimado</h2>
              <p className="text-xs text-suave">Ritmo = líneas empacadas por hora en las 2 últimas horas completas. Cierre estimado = último corte + pendientes ÷ ritmo. Cierre del día: 21:00. Toca un área para ver sus pickers.</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{info.map((x) => (
                <Link key={x.a} href={qs({ area: x.a })} scroll={false} className={`grid gap-2 rounded-xl border p-3.5 ${sel?.a === x.a ? "border-marca ring-2 ring-marca" : "border-borde"}`}>
                  <span className="flex justify-between font-bold"><span>{x.a}</span><span className="rounded-full px-2 py-0.5 text-[11px] text-white" style={{ background: sem(x.p) }}>{x.p.toFixed(2)}%</span></span>
                  <span className="h-2 overflow-hidden rounded bg-fondo"><i className="block h-full" style={{ width: `${x.p}%`, background: sem(x.p) }} /></span>
                  <span className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-suave">
                    <span>Ritmo actual<b className="block text-base text-texto tabular-nums">{fmtNum(Math.round(x.ritmo))} lín/h</b></span>
                    <span>Pickers activos<b className="block text-base text-texto">{x.auto ? "—" : x.np}</b></span>
                    <span>Por picker<b className="block text-base text-texto tabular-nums">{x.auto ? "automático" : x.np ? `${fmtNum(Math.round(x.ritmo / x.np))} lín/h` : "—"}</b></span>
                    <span>Pendientes<b className="block text-base text-texto tabular-nums">{fmtNum(x.pend)} lín</b></span></span>
                  <span className="border-t border-dashed border-borde pt-2 text-sm">{x.pend <= 0 ? <>Cerrado{x.fin ? <> a las <b className="text-lg">{x.fin}</b></> : <b className="text-lg"> ✓</b>}{x.fin && x.fin > "21:00" ? <span className="ml-1 text-xs font-semibold text-marca">(después de las 21:00)</span> : x.fin ? <span className="ml-1 text-xs font-semibold text-green-700 dark:text-green-400">✓ antes de las 21:00</span> : null}</> : <>Cierre estimado: <b className="text-lg">{x.cierre}</b></>}</span>
                  {x.pend > 0 && (x.quedan === 0
                    ? <span className="rounded-md bg-green-50 px-2 py-1.5 text-xs font-semibold text-green-700 dark:bg-green-950 dark:text-green-400">✓ Llega al cierre de las 21:00</span>
                    : <span className="rounded-md bg-red-50 px-2 py-1.5 text-xs text-marca dark:bg-red-950"><b>No llega a las 21:00:</b> quedarían <b>{fmtNum(x.quedan)} lín</b> pendientes{x.necesario ? <> · necesita {fmtNum(Math.round(x.necesario))} lín/h</> : null}</span>)}
                </Link>))}</div>
            </section>
            <section className="rounded-xl bg-tarjeta p-5">
              <h2 className="font-semibold">Productividad de pickers · {sel?.a}</h2>
              {sel?.auto ? <p className="mt-2 rounded-lg bg-fondo p-3 text-sm">Esta área se empaca con el usuario del sistema (wms_api): no hay productividad por persona. Ritmo del área: <b>{fmtNum(Math.round(sel.ritmo))} líneas/hora</b>.</p> : (<>
                <p className="text-xs text-suave">{ps.length} pickers · promedio {fmtNum(Math.round(prom))} líneas/hora por persona · meta {META}</p>
                <div className="mt-3 max-h-[640px] overflow-auto"><table className="w-full min-w-[640px] text-[12.5px] tabular-nums">
                  <thead className="sticky top-0"><tr>{["#", "Picker", "Líneas", "Bandejas", "Horas", "Líneas / hora"].map((h, i) => <th key={h} className={`${th} ${i < 2 ? "text-left" : "text-right"}`}>{h}</th>)}
                    {hsP.map((h) => <th key={h} className={`${th} text-center`}>{h}–{h + 1}{h === Math.floor(hCorte) ? " ⏳" : ""}</th>)}</tr></thead>
                  <tbody>{ps.map((x, i) => (
                    <tr key={x.u} className="border-b border-borde text-right"><td className="px-2 py-1 text-left text-suave">{i + 1}</td>
                      <td className="px-2 py-1 text-left"><b>{x.n}</b>{x.n !== x.u && <span className="block font-mono text-[10px] text-suave">{x.u}</span>}</td>
                      <td className="px-2 py-1">{fmtNum(x.l)}</td><td className="px-2 py-1">{fmtNum(x.b)}</td><td className="px-2 py-1">{x.hs.toFixed(1)}</td>
                      <td className="px-2 py-1">{x.lph != null ? <span className="flex items-center justify-end gap-2"><i className="block h-2 w-20 overflow-hidden rounded bg-fondo"><i className="block h-full" style={{ width: `${Math.min(100, (x.lph / 200) * 100)}%`, background: semM(x.lph) }} /></i><b>{fmtNum(Math.round(x.lph))}</b></span> : <span className="text-suave">poco tiempo</span>}</td>
                      {hsP.map((h) => { const v = N(x.hh?.[h]); return <td key={h} className="p-0.5 text-center"><span className="inline-block min-w-[36px] rounded px-1 font-semibold" style={v ? { background: semM(v), color: "white" } : undefined}>{v ? fmtNum(v) : "·"}</span></td>; })}</tr>))}</tbody>
                </table></div>
                <p className="mt-2 flex flex-wrap gap-3 text-xs text-suave"><span>Verde ≥ {META} lín/h (meta)</span><span>Ámbar ≥ {Math.round(META * 0.66)}</span><span>Rojo menos</span><span>· = no pickeó esa hora</span><span>⏳ = hora en curso</span></p>
              </>)}
            </section>
          </>);
        })()}
      </>)}
    </div>
  );
}
