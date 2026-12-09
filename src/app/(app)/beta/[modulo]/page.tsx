import { notFound } from "next/navigation";
import { CheckCircle2, Circle, XCircle } from "lucide-react";
import { Barras } from "@/components/Graficos";
import { Lineas } from "@/components/Lineas";
import { fmtNum, fmtSoles } from "@/lib/formato";
import { BETAS } from "./datos";

const COLOR = { ok: "text-green-700 dark:text-green-400", alerta: "text-amber-600", mal: "text-red-600" };
const CHIP: Record<string, string> = { Crítico: "bg-red-100 text-red-800", "En curso": "bg-amber-100 text-amber-900", Atendido: "bg-green-100 text-green-800" };

export default async function Beta({ params }: { params: Promise<{ modulo: string }> }) {
  const { modulo } = await params;
  const b = BETAS[modulo];
  if (!b) notFound();
  const th = "bg-grafito px-2 py-2 text-left font-semibold text-white whitespace-nowrap";
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-sky-300 bg-sky-50 px-4 py-2.5 text-sm text-sky-900 dark:bg-sky-950/40 dark:text-sky-200">
        <span className="rounded bg-sky-600 px-2 py-0.5 text-xs font-bold text-white">BETA · DEMO</span>
        Maqueta con datos de ejemplo para mostrar el módulo. Ninguna cifra es real.
      </div>
      <header><p className="text-sm text-suave">{b.etapa}</p><h1 className="text-2xl font-extrabold">{b.titulo}</h1>
        <p className="max-w-3xl text-sm text-suave">{b.problema}</p></header>
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {b.kpis.map((k) => (
          <div key={k.t} className="rounded-xl bg-tarjeta p-4"><p className="text-xs text-suave">{k.t}</p>
            <p className={`mt-1 text-xl font-bold tabular-nums ${k.e ? COLOR[k.e] : ""}`}>{k.v}</p>{k.s && <p className="text-xs text-suave">{k.s}</p>}</div>))}
      </section>
      {(b.barras || b.linea) && (
        <div className="grid gap-4 lg:grid-cols-2">
          {b.linea && <div className={b.barras ? "" : "lg:col-span-2"}><Lineas titulo={b.linea.titulo} series={b.linea.series} datos={b.linea.datos} min={0} /></div>}
          {b.barras && <div className={b.linea ? "" : "lg:col-span-2"}><Barras titulo={b.barras.titulo} max={b.barras.pct ? 100 : undefined}
            fmt={b.barras.pct ? (n) => `${n.toFixed(2)}%` : b.barras.soles ? fmtSoles : fmtNum} datos={b.barras.datos} /></div>}
        </div>)}
      {b.tabla && (
        <section className="rounded-xl bg-tarjeta p-5">
          <h2 className="mb-3 font-semibold text-marca">{b.tabla.titulo}</h2>
          <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-sm">
            <thead><tr>{b.tabla.cols.map((c) => <th key={c} className={th}>{c}</th>)}</tr></thead>
            <tbody>{b.tabla.filas.map((f, i) => (
              <tr key={i} className="border-b border-borde">{f.map((v, j) => (
                <td key={j} className="px-2 py-2 tabular-nums">{j === b.tabla!.estadoCol ? <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${CHIP[String(v)] ?? "bg-fondo"}`}>{v}</span> : typeof v === "number" ? fmtNum(v) : v}</td>))}</tr>))}</tbody>
          </table></div>
        </section>)}
      {b.traza && (
        <section className="rounded-xl bg-tarjeta p-5">
          <h2 className="mb-4 font-semibold text-marca">{b.traza.titulo}</h2>
          <ol className="relative flex flex-col gap-4 border-l-2 border-borde pl-6 sm:flex-row sm:gap-0 sm:border-l-0 sm:border-t-2 sm:pl-0 sm:pt-5">
            {b.traza.pasos.map((p) => (
              <li key={p.t} className="relative sm:flex-1 sm:pr-3">
                <span className="absolute -left-[33px] top-0 bg-tarjeta sm:-top-[31px] sm:left-0">{p.ok === true ? <CheckCircle2 size={20} className="text-green-600" /> : p.ok === false ? <XCircle size={20} className="text-red-600" /> : <Circle size={20} className="text-suave" />}</span>
                <p className="text-sm font-semibold">{p.t}</p><p className="text-xs tabular-nums text-marca">{p.f}</p><p className="text-xs text-suave">{p.d}</p></li>))}
          </ol>
        </section>)}
      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-xl bg-tarjeta p-5"><h2 className="mb-2 font-semibold">Datos que necesita</h2>
          <ul className="list-disc pl-5 text-sm text-suave">{b.datos.map((d) => <li key={d}>{d}</li>)}</ul></section>
        <section className="rounded-xl bg-tarjeta p-5"><h2 className="mb-2 font-semibold">Qué gana el cliente</h2>
          <ul className="list-disc pl-5 text-sm text-suave">{b.beneficios.map((d) => <li key={d}>{d}</li>)}</ul></section>
      </div>
    </div>
  );
}
