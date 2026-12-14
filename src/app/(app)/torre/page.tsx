import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { obtenerPermisos } from "@/lib/permisos";
import { fmtNum, fmtSoles } from "@/lib/formato";

export const dynamic = "force-dynamic";
const CIERRE = 21, META_VAS = 99.5, TOPE_UCA = 85, META_ERI = 95;
type Est = "ok" | "wa" | "ba" | "na";
type Tarjeta = { href: string; m: string; k: string; v: string; e: Est; pill: string; p?: number; meta?: number; min?: number; d: [string, string][]; pie: string };
const N = (x: unknown) => Number(x ?? 0);
const pct = (x: number) => `${x.toFixed(2)}%`;
const hoyLima = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });

const C: Record<Est, string> = { ok: "text-green-700 dark:text-green-400", wa: "text-amber-600", ba: "text-red-600", na: "text-suave" };
const B: Record<Est, string> = { ok: "bg-green-600", wa: "bg-amber-500", ba: "bg-red-600", na: "bg-borde" };
const P: Record<Est, string> = { ok: "bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300", wa: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300", ba: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300", na: "bg-fondo text-suave" };

function Card({ t }: { t: Tarjeta }) {
  const min = t.min ?? 0, w = t.p == null ? 0 : Math.max(0, Math.min(100, ((t.p - min) / (100 - min)) * 100)), ms = t.meta == null ? null : ((t.meta - min) / (100 - min)) * 100;
  return (
          <Link key={t.href} href={t.href} className="flex flex-col gap-2 rounded-xl border border-transparent bg-tarjeta p-4 hover:border-marca">
            <span className="flex items-center justify-between gap-2"><span className="text-xs font-medium text-suave">{t.m}</span><span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold ${P[t.e]}`}>{t.pill}</span></span>
            <span className="text-sm font-semibold">{t.k}</span>
            <span className={`text-3xl font-bold tabular-nums ${C[t.e]}`}>{t.v}</span>
            {t.p != null && <span className="relative h-2 rounded-full bg-fondo"><i className={`absolute inset-y-0 left-0 rounded-full ${B[t.e]}`} style={{ width: `${w}%` }} />{ms != null && ms <= 100 && <i className="absolute -inset-y-1 w-0.5 bg-texto" style={{ left: `${ms}%` }} />}</span>}
            <span className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-suave">{t.d.map(([a, b]) => <span key={a}>{a}<b className="block text-sm text-texto tabular-nums">{b}</b></span>)}</span>
            {t.pie && <span className="mt-auto border-t border-dashed border-borde pt-2 text-xs text-suave">{t.pie}</span>}
          </Link>);
}

/** La bolsa tarda varios segundos: se carga aparte para no frenar el resto. */
async function Bolsa() {
  // Mismos filtros por defecto que el módulo Bolsa: trimestre en curso y gestión CONSIDERAR
  const trim = `Q${Math.floor(new Date().getMonth() / 3) + 1}`;
  const s = await createClient();
  const { data } = await s.rpc("bolsa_dashboard", { p_mes: null, p_semana: null, p_tipo: null, p_gestion: "CONSIDERAR", p_trim: trim, p_dia: null });
  const k = (data as { kpi?: { faltante: number; sobrante: number; neto: number } } | null)?.kpi;
  if (!k) return null;
  return <Card t={{ href: "/inventario/bolsa", m: `Bolsa de inventario · ${trim}`, k: "Neto", v: fmtSoles(N(k.neto)), e: N(k.neto) < 0 ? "wa" : "ok", pill: "Gestión considerar", d: [["Faltante", fmtSoles(N(k.faltante))], ["Sobrante", fmtSoles(N(k.sobrante))]], pie: "Trimestre en curso, igual que el módulo Bolsa" }} />;
}

export default async function Torre() {
  const s = await createClient();
  const { nivel } = await obtenerPermisos();
  const ve = (h: string) => nivel(h) !== "ninguno";
  const mes = hoyLima().slice(0, 7);
  const safe = async <T,>(on: boolean, f: () => PromiseLike<{ data: unknown }>) => { if (!on) return null; try { return ((await f()).data ?? null) as T | null; } catch { return null; } };
  type Pick = { dias?: string[] | null; corte?: string | null; matriz?: { a: string; asig: number; emp: number }[] | null; area_hora?: { a: string; h: number; l: number }[] | null };
  type Vas = { kpi: { lineas: number; errores: number; bansas: number; bansas_err: number }; pick: { k: string; l: number; e: number }[] | null };
  const [pk, vas, uca, sp, mer, eri] = await Promise.all([
    safe<Pick>(ve("/operaciones/picking"), () => s.rpc("picking_dash", { p_dia: null, p_cluster: null })),
    safe<Vas>(ve("/inventario/vas"), () => s.rpc("vas_eficiencia", { p_mes: mes, p_area: null })),
    safe<{ area: string; capacidad: number; ocupadas: number; libres: number }[]>(ve("/inventario/uca"), () => s.rpc("uca_por_pasillo")),
    safe<{ kpi: { skus: number; valor: number; lineas: number; unidades: number } }>(ve("/inventario/shortpick"), () => s.rpc("shortpick_resumen", { p_mes: mes })),
    safe<{ kpi: { curso: number; prom: number | null; mescurso: string | null } }>(ve("/inventario/merma"), () => s.rpc("merma_dash", { p_area: null, p_familia: null, p_mes: null, p_semana: null })),
    safe<{ mes: string; skus: number; con_dif: number }[]>(ve("/inventario/eru"), () => s.rpc("eri_mensual")),
  ]);
  const T: Tarjeta[] = [], alertas: { r: boolean; t: string; m: string }[] = [];

  // Picking: avance del día y proyección al cierre de las 21:00 (ritmo = promedio de las 2 últimas horas completas)
  if (pk?.dias?.length) {
    const corte = pk.corte ? new Date(pk.corte + "Z") : null, hC = corte ? corte.getUTCHours() + corte.getUTCMinutes() / 60 : 0;
    const M = pk.matriz ?? [], AH = (pk.area_hora ?? []).map((x) => ({ a: x.a, h: N(x.h), l: N(x.l) }));
    const areas = [...new Set(M.map((x) => x.a))];
    const A = M.reduce((t, x) => t + N(x.asig), 0), E = M.reduce((t, x) => t + N(x.emp), 0);
    const resta = Math.max(0, CIERRE - hC);
    const inf = areas.map((a) => {
      const xs = M.filter((x) => x.a === a), pend = xs.reduce((t, x) => t + N(x.asig) - N(x.emp), 0);
      const hs = AH.filter((x) => x.a === a && x.h < Math.floor(hC)).sort((p, q) => p.h - q.h).slice(-2);
      const ritmo = hs.length ? hs.reduce((t, x) => t + x.l, 0) / hs.length : 0;
      return { a, pend, quedan: Math.max(0, Math.round(pend - ritmo * resta)) };
    });
    const no = inf.filter((x) => x.pend > 0 && x.quedan > 0).sort((p, q) => q.quedan - p.quedan);
    no.forEach((x) => alertas.push({ r: true, m: "Picking", t: `${x.a} no llega a las 21:00: quedarían ${fmtNum(x.quedan)} líneas pendientes.` }));
    const av = A ? (E / A) * 100 : 0;
    T.push({ href: "/operaciones/picking", m: "Picking · avance del día", k: "Líneas empacadas", v: pct(av), p: av, meta: 100, e: no.length ? "ba" : av >= 100 ? "ok" : "wa",
      pill: no.length ? `${no.length} área${no.length > 1 ? "s" : ""} no llega${no.length > 1 ? "n" : ""}` : "Llega a las 21:00",
      d: [["Pendientes", `${fmtNum(A - E)} lín`], ["Quedarían a las 21:00", `${fmtNum(no.reduce((t, x) => t + x.quedan, 0))} lín`]],
      pie: corte ? `Último corte ${corte.toISOString().slice(11, 16)} · cierre fijo 21:00` : "Cierre fijo 21:00" });
  }
  if (vas?.kpi?.lineas) {
    const k = vas.kpi, e = ((k.lineas - k.errores) / k.lineas) * 100, eb = ((k.bansas - k.bansas_err) / k.bansas) * 100;
    const kis = (vas.pick ?? []).find((x) => x.k.startsWith("KiSoft"));
    if (e < META_VAS) alertas.push({ r: e < 98, m: "VAS", t: `Eficiencia por línea en ${pct(e)}, bajo la meta de ${pct(META_VAS)}.` });
    if (kis && kis.l && ((kis.l - kis.e) / kis.l) * 100 < META_VAS) alertas.push({ r: false, m: "VAS", t: `KiSoft (Knapp) en ${pct(((kis.l - kis.e) / kis.l) * 100)} por línea.` });
    T.push({ href: "/inventario/vas", m: "VAS · auditoría del mes", k: "Eficiencia por línea", v: pct(e), p: e, meta: META_VAS, min: 95, e: e >= META_VAS ? "ok" : e >= 98 ? "wa" : "ba", pill: `Meta ${pct(META_VAS)}`,
      d: [["Por bansa", pct(eb)], ["Líneas con error", `${fmtNum(k.errores)} de ${fmtNum(k.lineas)}`]], pie: kis ? `KiSoft: ${fmtNum(kis.e)} de ${fmtNum(k.errores)} errores` : "" });
  }
  if (uca?.length) {
    const cap = uca.reduce((t, x) => t + N(x.capacidad), 0), oc = uca.reduce((t, x) => t + N(x.ocupadas), 0), p = cap ? (oc / cap) * 100 : 0;
    const por = new Map<string, [number, number]>(); uca.forEach((x) => { const v = por.get(x.area) ?? [0, 0]; v[0] += N(x.ocupadas); v[1] += N(x.capacidad); por.set(x.area, v); });
    por.forEach(([o, c], a) => { if (c && (o / c) * 100 > TOPE_UCA) alertas.push({ r: false, m: "UCA", t: `Área ${a} al ${pct((o / c) * 100)} de ocupación (tope ${TOPE_UCA}%).` }); });
    T.push({ href: "/inventario/uca", m: "UCA almacén", k: "Ocupación", v: pct(p), p, meta: TOPE_UCA, e: p <= TOPE_UCA ? "ok" : p <= 95 ? "wa" : "ba", pill: `Tope ${TOPE_UCA}%`,
      d: [["Ocupadas", fmtNum(oc)], ["Libres", fmtNum(cap - oc)]], pie: [...por].map(([a, [o, c]]) => `${a} ${c ? Math.round((o / c) * 100) : 0}%`).join(" · ") });
  }
  if (sp?.kpi) T.push({ href: "/inventario/shortpick", m: "Shortpick · mes", k: "Líneas con shortpick", v: fmtNum(N(sp.kpi.lineas)), e: N(sp.kpi.lineas) ? "wa" : "ok", pill: fmtSoles(N(sp.kpi.valor)),
    d: [["SKUs", fmtNum(N(sp.kpi.skus))], ["Unidades", fmtNum(N(sp.kpi.unidades))]], pie: "Mes en curso" });
  if (eri?.length) {
    const u = [...eri].sort((a, b) => b.mes.localeCompare(a.mes))[0], p = u.skus ? (1 - u.con_dif / u.skus) * 100 : 0;
    if (p < META_ERI) alertas.push({ r: false, m: "Inventario", t: `ERI de ${u.mes} en ${pct(p)}, bajo ${META_ERI}%.` });
    T.push({ href: "/inventario/eru", m: "Inventario · ERI", k: `Exactitud por SKU (${u.mes})`, v: pct(p), p, meta: META_ERI, min: 50, e: p >= META_ERI ? "ok" : p >= 85 ? "wa" : "ba", pill: `Meta ${META_ERI}%`,
      d: [["SKUs contados", fmtNum(N(u.skus))], ["Con diferencia", fmtNum(N(u.con_dif))]], pie: "Último mes con conteo" });
  }
  if (mer?.kpi) {
    const c = N(mer.kpi.curso), pr = N(mer.kpi.prom);
    T.push({ href: "/inventario/merma", m: `Merma · ${mer.kpi.mescurso ?? "mes"}`, k: "Merma del último mes S/", v: fmtSoles(c), e: pr && c > pr ? "wa" : "ok", pill: pr ? `Prom. ${fmtSoles(pr)}` : "—",
      d: [["Vs promedio mensual", pr ? pct(((c - pr) / pr) * 100) : "—"], ["Mes", mer.kpi.mescurso ?? "—"]], pie: "Promedio de los meses cargados" });
  }
  alertas.sort((a, b) => Number(b.r) - Number(a.r));
  return (
    <div className="flex flex-col gap-5">
      <header><p className="text-sm text-suave">Torre de control</p><h1 className="text-2xl font-extrabold">Tablero ejecutivo</h1>
        <p className="text-sm text-suave">Todos los indicadores del CD en una pantalla. Toca una tarjeta para ir al detalle.</p></header>
      <section className="rounded-xl bg-tarjeta p-4">
        <h2 className="mb-2 font-semibold">Alertas ({alertas.length})</h2>
        {!alertas.length ? <p className="text-sm text-green-700 dark:text-green-400">Todo dentro de meta ✓</p> : <div className="grid gap-2">{alertas.map((a, i) => (
          <p key={i} className={`flex items-start gap-2 rounded-lg px-3 py-2 text-sm ${a.r ? "bg-red-50 dark:bg-red-950/40" : "bg-amber-50 dark:bg-amber-950/40"}`}>
            <span className={`mt-1.5 size-2 flex-none rounded-full ${a.r ? "bg-red-600" : "bg-amber-500"}`} /><span><b>{a.m}:</b> {a.t}</span></p>))}</div>}
      </section>
      {!T.length ? <p className="rounded-xl bg-tarjeta p-5 text-sm text-suave">No tienes acceso a ningún indicador o aún no hay data cargada.</p> :
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{T.map((t) => <Card key={t.href} t={t} />)}
          {ve("/inventario/bolsa") && <Suspense fallback={<div className="rounded-xl bg-tarjeta p-4 text-sm text-suave">Bolsa de inventario · calculando…</div>}><Bolsa /></Suspense>}</div>}
      <p className="text-xs text-suave">Metas: VAS {META_VAS}% · ocupación UCA ≤ {TOPE_UCA}% · ERI {META_ERI}% · cierre de picking 21:00. Solo ves los indicadores de los módulos a los que tienes acceso.</p>
    </div>
  );
}
