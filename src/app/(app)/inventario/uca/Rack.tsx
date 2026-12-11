"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { fmtNum } from "@/lib/formato";
import { ucaRack, type Celda } from "./actions";

/** Vista 2D del frente del rack: columnas = bahías, filas = niveles (arriba el más alto); cada cuadro = una posición (paleta). */
export function Rack({ pasillos, inicial }: { pasillos: { k: string; a: string; pos: number; oc: number }[]; inicial?: string }) {
  const areas = useMemo(() => [...new Set(pasillos.map((x) => x.a))].sort(), [pasillos]);
  const [area, setArea] = useState(pasillos.find((x) => x.k === inicial)?.a ?? areas[0] ?? "");
  const lista = useMemo(() => pasillos.filter((x) => x.a === area).sort((x, y) => x.k.localeCompare(y.k, "es", { numeric: true })), [pasillos, area]);
  const [pas, setPas] = useState(inicial && pasillos.some((x) => x.k === inicial) ? inicial : lista[0]?.k ?? "");
  const cambiarArea = (a: string) => { setArea(a); setPas(pasillos.filter((x) => x.a === a).sort((x, y) => x.k.localeCompare(y.k, "es", { numeric: true }))[0]?.k ?? ""); };
  const [celdas, setCeldas] = useState<Celda[]>([]);
  const [sel, setSel] = useState<Celda | null>(null);
  const [oculto, setOculto] = useState(false);
  useEffect(() => { try { setOculto(localStorage.getItem("uca-rack-oculto") === "1"); } catch {} }, []);
  const [p, start] = useTransition();
  useEffect(() => { if (pas) start(async () => { setSel(null); setCeldas(await ucaRack(pas)); }); }, [pas]);
  const bahias = useMemo(() => [...new Set(celdas.map((c) => c.bahia))].sort((a, b) => a - b), [celdas]);
  const niveles = useMemo(() => [...new Set(celdas.map((c) => c.nivel))].sort((a, b) => b - a), [celdas]);
  const oc = celdas.filter((c) => c.unidades > 0).length;
  const tono = (c: Celda) => (c.unidades > 0 ? "rgb(234,108,0)" : undefined);
  return (
    <section className="rounded-xl bg-tarjeta p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div><h2 className="font-semibold text-marca">Vista del rack · frente del pasillo</h2>
          <p className="text-xs text-suave">Cada cuadro es una posición (paleta). Naranja = ocupada · blanco = libre. Toca una posición para ver su detalle. Esta vista tiene su propio filtro de área; no la afectan los filtros de arriba.</p></div>
        <div className="flex items-center gap-3">
        <button onClick={() => { const v = !oculto; setOculto(v); try { localStorage.setItem("uca-rack-oculto", v ? "1" : "0"); } catch {} }} className="h-9 rounded-lg border border-borde px-3 text-sm font-semibold text-suave hover:text-texto">{oculto ? "Mostrar" : "Ocultar"}</button>
        <label className="flex items-center gap-2 text-sm">Área
          <select value={area} onChange={(e) => cambiarArea(e.target.value)} className="h-9 rounded-lg border border-borde bg-tarjeta px-2">
            {areas.map((a) => <option key={a} value={a}>{a || "Sin área"}</option>)}</select></label></div>
      </div>
      <div className={oculto ? "hidden" : ""}>
      {/* Selector rápido de pasillos como mapa */}
      <div className="mb-4 flex flex-wrap gap-1.5">{lista.map((x) => { const u = x.pos ? x.oc / x.pos : 0; return (
        <button key={x.k} onClick={() => setPas(x.k)} title={`${x.k}: ${x.oc}/${x.pos}`}
          className={`rounded-md border px-2 py-1 text-xs font-semibold ${pas === x.k ? "border-marca ring-2 ring-marca" : "border-borde"}`}
          style={{ background: `rgba(234,108,0,${0.08 + u * 0.8})`, color: u > 0.55 ? "white" : undefined }}>{x.k.split("-")[1] ?? x.k}</button>); })}</div>
      {p ? <p className="text-sm text-suave">Cargando rack…</p> : !celdas.length ? <p className="text-sm text-suave">Sin posiciones para este pasillo.</p> : (<>
        <p className="mb-2 text-sm"><b>{pas}</b> · {fmtNum(oc)} de {fmtNum(celdas.length)} posiciones ocupadas · <b className="text-marca">{((oc / celdas.length) * 100).toFixed(2)}%</b></p>
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_240px]">
        <div className="min-w-0 overflow-x-auto pb-2">
          <table className="border-collapse">
            <tbody>
              {niveles.map((n) => (
                <tr key={n} className="h-8">
                  <td className="sticky left-0 whitespace-nowrap bg-tarjeta pr-2 text-right text-[10px] leading-none text-suave">Nv {n}</td>
                  {bahias.map((b) => { const cs = celdas.filter((c) => c.bahia === b && c.nivel === n); return (
                    <td key={b} className={`border-x-2 border-tarjeta px-[3px] py-[2px] align-middle ${bahias.indexOf(b) % 2 ? "bg-fondo" : "bg-grafito/10"}`}>
                      <div className="flex gap-[2px]">{cs.length ? cs.map((c) => (
                        <button key={c.ubicacion} onClick={() => setSel(c)} title={`${c.ubicacion} · ${c.unidades > 0 ? `${fmtNum(Number(c.unidades))} und` : "libre"}`}
                          className={`h-5 w-4 rounded-[3px] border ${sel?.ubicacion === c.ubicacion ? "border-grafito ring-2 ring-grafito" : c.unidades > 0 ? "border-orange-700/40" : "border-borde bg-white dark:bg-neutral-800"}`}
                          style={{ background: tono(c) }} />)) : <span className="block h-5 w-4" />}</div>
                    </td>); })}
                </tr>))}
              <tr className="h-8"><td />{bahias.map((b, i) => <td key={b} className={`border-x-2 border-tarjeta text-center text-[10px] font-semibold ${i % 2 ? "bg-fondo" : "bg-grafito/10"}`}>B{String(b).padStart(2, "0")}</td>)}</tr>
            </tbody>
          </table>
        </div>
        <div>
          <table className="w-full"><tbody>
            {niveles.map((n) => { const cs = celdas.filter((c) => c.nivel === n), v = cs.length ? (cs.filter((c) => c.unidades > 0).length / cs.length) * 100 : 0; return (
              <tr key={n} className="h-8"><td className="whitespace-nowrap pr-2 text-[10px] leading-none text-suave">Nv {n}</td><td className="w-full pr-2"><div className="relative h-2.5 rounded bg-fondo"><i className={`absolute inset-y-0 left-0 rounded ${v >= 85 ? "bg-red-600" : v >= 70 ? "bg-amber-500" : "bg-green-600"}`} style={{ width: `${v}%` }} /></div></td>
                <td className="whitespace-nowrap text-right text-[11px] tabular-nums">{v.toFixed(2)}%</td></tr>); })}
            <tr className="h-8"><td /><td /><td /></tr>
          </tbody></table>
          <p className="mt-2 text-sm font-semibold">UCA por nivel · {pas}</p>
          <p className="flex flex-wrap gap-x-3 text-[11px] text-suave"><span>Verde &lt; 70%</span><span>Ámbar 70–85%</span><span>Rojo ≥ 85%</span></p></div>
        </div>
        <p className="text-xs text-suave">Cada franja de color es una bahía (B01, B02…) con sus posiciones dentro · Izquierda: nivel</p>
        {sel && (
          <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1 rounded-lg border border-borde p-3 text-sm">
            <b className="font-mono">{sel.ubicacion}</b><span>Bahía {sel.bahia} · Nivel {sel.nivel} · Altura {sel.altura ?? "—"}</span>
            {sel.unidades > 0 ? <span className="font-semibold text-marca">{fmtNum(Number(sel.unidades))} und · {sel.lpns} LPN · {sel.skus} SKU{sel.skus > 1 ? "s" : ""}</span> : <span className="font-semibold text-green-700">Libre</span>}
            {sel.unidades > 0 && <span className="basis-full">{sel.sku ? <><b className="font-mono">{sel.sku}</b> · {sel.descripcion ?? "sin descripción en el maestro"}{sel.skus > 1 && <span className="text-suave"> (SKU principal; hay {sel.skus} en la posición)</span>}</> : <span className="text-suave">Vuelve a cargar el stock del WMS para ver el producto.</span>}</span>}
          </div>)}
      </>)}
      </div>
    </section>
  );
}
