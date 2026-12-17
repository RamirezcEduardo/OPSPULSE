import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { fmtNum } from "@/lib/formato";
import { GraficoEvo } from "./Grafico";

export const dynamic = "force-dynamic";
type Fila = [string, string, string, number, number]; // corte, área, pasillo, ocupadas, posiciones
const ddmm = (c: string) => `${c.slice(8, 10)}/${c.slice(5, 7)}`;
const dias = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

/** Cortes con caída brusca (−15%) que se recupera en el siguiente (+10%): reporte WMS incompleto. */
function anomalos(serie: { c: string; v: number }[]) {
  return serie.filter((p, i) => i > 0 && i < serie.length - 1 && p.v < serie[i - 1].v * 0.85 && serie[i + 1].v > p.v * 1.1).map((p) => p.c);
}

/** Resumen de una serie: hoy, primera, pico, cambio vs ~7 días antes y ritmo por día. */
function resumen(serie: { c: string; v: number }[], malos: string[]) {
  const ok = serie.filter((p) => !malos.includes(p.c));
  const ult = ok[ok.length - 1], pri = ok[0];
  const pico = ok.reduce((m, p) => (p.v > m.v ? p : m), pri);
  const ref = [...ok].reverse().find((p) => dias(p.c, ult.c) >= 7) ?? pri;
  const d = Math.max(dias(ref.c, ult.c), 1);
  return { hoy: ult.v, fhoy: ult.c, ini: pri.v, pico: pico.v, fpico: pico.c, ref: ref.c, dif: ult.v - ref.v, ritmo: (ult.v - ref.v) / d };
}

export default async function Evolutivo({ searchParams }: { searchParams: Promise<{ zona?: string }> }) {
  const sp = await searchParams;
  const s = await createClient();
  const { data, error } = await s.rpc("uca_evolutivo");
  const filas = (data ?? []) as Fila[];
  if (error) return <p className="text-sm text-red-600">No se pudo leer el historial: {error.message}</p>;
  if (!filas.length) return <p className="text-sm text-suave">Aún no hay cargas del UCA en el historial.</p>;

  const cortes = [...new Set(filas.map((f) => f[0]))].sort();
  const areas = [...new Set(filas.map((f) => f[1]))].sort();
  const tot = new Map<string, number>();
  filas.forEach(([c, a, , oc]) => tot.set(`${a}|${c}`, (tot.get(`${a}|${c}`) ?? 0) + oc));
  const serieArea = (a: string) => cortes.map((c) => ({ c, v: tot.get(`${a}|${c}`) ?? 0 }));
  const malos = new Map(areas.map((a) => [a, anomalos(serieArea(a))]));
  const todosMalos = [...new Set([...malos.values()].flat())];
  const zona = areas.includes(sp.zona ?? "") ? sp.zona! : areas.includes("BA") ? "BA" : areas[0];

  // Gráfico general: zonas pequeñas juntas; las grandes (>3× la menor) en su propio gráfico
  const hoyA = new Map(areas.map((a) => [a, resumen(serieArea(a), malos.get(a)!).hoy]));
  const min = Math.min(...[...hoyA.values()].filter((v) => v > 0));
  const grandes = areas.filter((a) => (hoyA.get(a) ?? 0) > min * 3);
  const chicas = areas.filter((a) => !grandes.includes(a));
  const datosA = (lista: string[]) => cortes.map((c) => Object.fromEntries([["x", ddmm(c)], ...lista.map((a) => [a, tot.get(`${a}|${c}`) ?? 0])]));

  const pasillos = [...new Set(filas.filter((f) => f[1] === zona).map((f) => f[2]))].sort();
  const oc = new Map(filas.filter((f) => f[1] === zona).map((f) => [`${f[2]}|${f[0]}`, f[3]]));
  const conUso = pasillos.filter((p) => cortes.some((c) => (oc.get(`${p}|${c}`) ?? 0) > 0));
  const zm = malos.get(zona) ?? [];
  const tabla = conUso.map((p) => ({ p, ...resumen(cortes.map((c) => ({ c, v: oc.get(`${p}|${c}`) ?? 0 })), zm) }));
  const estado = (r: (typeof tabla)[number]) => r.ritmo <= -1 ? { t: "Vaciándose", k: "text-green-700 dark:text-green-400" } : r.ritmo >= 1 ? { t: "Llenándose", k: "text-amber-600" } : { t: "Estable", k: "text-suave" };
  const th = "px-3 py-2 text-right font-semibold first:text-left";

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold">Evolutivo de ocupación por zona</h1>
        <p className="text-sm text-suave">Ubicaciones ocupadas en cada carga del UCA · {ddmm(cortes[0])} al {ddmm(cortes[cortes.length - 1])} · {cortes.length} cargas
          {todosMalos.length > 0 && <> · <span className="text-amber-600">⚠ {todosMalos.map(ddmm).join(", ")}: reporte WMS incompleto, no se usa en los cálculos</span></>}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {areas.map((a) => {
          const r = resumen(serieArea(a), malos.get(a)!);
          const baja = r.dif <= 0;
          return (
            <Link key={a} href={`?zona=${a}`} className={`rounded-xl bg-tarjeta p-4 ${a === zona ? "ring-2 ring-marca" : ""}`}>
              <div className="flex justify-between"><b>{a}</b>
                <span className={`text-sm font-semibold ${baja ? "text-green-700 dark:text-green-400" : "text-amber-600"}`}>{baja ? "▼" : "▲"} {r.dif > 0 ? "+" : ""}{fmtNum(r.dif)} vs {ddmm(r.ref)}</span></div>
              <p className="my-1 text-3xl font-bold tabular-nums">{fmtNum(r.hoy)} <span className="text-sm font-normal text-suave">ocupadas al {ddmm(r.fhoy)}</span></p>
              <p className="text-xs text-suave">Primera carga {fmtNum(r.ini)} · Pico {fmtNum(r.pico)} ({ddmm(r.fpico)}) · Ritmo {r.ritmo > 0 ? "+" : ""}{r.ritmo.toFixed(1)} ubic/día</p>
            </Link>);
        })}
      </div>

      {chicas.length > 0 && <GraficoEvo titulo={`${chicas.join(" · ")} — ubicaciones ocupadas por carga`} datos={datosA(chicas)} series={chicas} alertas={chicas.flatMap((a) => malos.get(a)!).map(ddmm)} />}
      {grandes.map((a) => <GraficoEvo key={a} titulo={`${a} — ubicaciones ocupadas por carga`} datos={datosA([a])} series={[a]} alertas={malos.get(a)!.map(ddmm)} />)}

      <nav className="flex flex-wrap items-center gap-2 text-sm"><span className="text-suave">Zona:</span>
        {areas.map((a) => <Link key={a} href={`?zona=${a}`} className={`rounded-lg border px-3 py-1.5 ${a === zona ? "border-marca font-semibold text-marca" : "border-borde"}`}>{a}</Link>)}</nav>

      <GraficoEvo titulo={`${zona} por pasillo`} alto={300} series={conUso} alertas={zm.map(ddmm)}
        datos={cortes.map((c) => Object.fromEntries([["x", ddmm(c)], ...conUso.map((p) => [p, oc.get(`${p}|${c}`) ?? 0])]))} />

      <section className="overflow-x-auto rounded-xl bg-tarjeta">
        <table className="w-full text-sm tabular-nums">
          <thead className="bg-grafito text-white"><tr>{["Pasillo", "Primera carga", "Pico", "Hoy", "vs pico", "Ritmo (ubic/día)", "Estado"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
          <tbody>{tabla.map((r) => { const e = estado(r); return (
            <tr key={r.p} className="border-t border-borde">
              <td className="px-3 py-2 font-semibold">{r.p}</td><td className="px-3 py-2 text-right">{fmtNum(r.ini)}</td>
              <td className="px-3 py-2 text-right">{fmtNum(r.pico)} <span className="text-xs text-suave">({ddmm(r.fpico)})</span></td>
              <td className="px-3 py-2 text-right font-bold">{fmtNum(r.hoy)}</td>
              <td className={`px-3 py-2 text-right ${r.hoy < r.pico ? "text-green-700 dark:text-green-400" : ""}`}>{r.hoy - r.pico > 0 ? "+" : ""}{fmtNum(r.hoy - r.pico)}</td>
              <td className="px-3 py-2 text-right">{r.ritmo > 0 ? "+" : ""}{r.ritmo.toFixed(1)}</td>
              <td className={`px-3 py-2 text-right font-semibold ${e.k}`}>{e.t}</td></tr>); })}</tbody>
        </table>
      </section>
      <p className="text-xs text-suave">Fuente: foto que guarda OpsPulse en cada carga del UCA. El ritmo compara la última carga con la de hace ~7 días.</p>
    </div>
  );
}
