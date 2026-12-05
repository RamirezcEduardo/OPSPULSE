"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Download, Search, Upload } from "lucide-react";
import * as XLSX from "xlsx";
import { ACEPTA, leerArchivo } from "@/lib/parsers/archivo";
import { fmtNum } from "@/lib/formato";
import { buscarProducto, guardarCostos } from "./actions";

type Sin = { cod_alternat: string; descripcion: string; donde: string; movimientos: number; ultimo: string | null };
const num = (v: string) => { const x = Number(String(v).replace(",", ".").replace(/[^\d.]/g, "")); return Number.isFinite(x) && String(v).trim() !== "" ? x : null; };

export function Editor({ sinCosto }: { sinCosto: Sin[] }) {
  const [val, setVal] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [q, setQ] = useState("");
  const [res, setRes] = useState<Awaited<ReturnType<typeof buscarProducto>> | null>(null);
  const [p, start] = useTransition();
  const router = useRouter();
  const listos = Object.entries(val).map(([k, v]) => ({ cod_alternat: k, costo: num(v) })).filter((x): x is { cod_alternat: string; costo: number } => x.costo != null);
  const guardar = (filas: { cod_alternat: string; costo: number }[]) => start(async () => {
    const r = await guardarCostos(filas); setMsg({ ok: r.ok, t: r.mensaje }); if (r.ok) { setVal({}); setRes(null); router.refresh(); }
  });
  async function subir(f: File) {
    setMsg(null);
    const filas = await leerArchivo(f);
    const k = (r: Record<string, string>, re: RegExp) => { const c = Object.keys(r).find((x) => re.test(x)); return c ? r[c] : ""; };
    const xs = filas.map((r) => ({ cod_alternat: k(r, /^cod/i).trim(), costo: num(k(r, /costo|valor/i)) })).filter((x): x is { cod_alternat: string; costo: number } => !!x.cod_alternat && x.costo != null);
    if (!xs.length) return setMsg({ ok: false, t: "No encontré filas con código (cod_alternat) y costo (costo_unitario)." });
    guardar(xs);
  }
  const plantilla = () => { const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([["cod_alternat", "descripcion", "donde_aparece", "costo_unitario"], ...sinCosto.map((x) => [x.cod_alternat, x.descripcion, x.donde, ""])]), "COSTOS"); XLSX.writeFile(wb, "SKU_sin_costo.xlsx"); };
  const inp = "h-9 w-28 rounded-lg border border-borde bg-tarjeta px-2 text-right text-sm tabular-nums";
  const fila = (cod: string, desc: string, extra: React.ReactNode, actual?: number | null) => (
    <tr key={cod} className="border-b border-borde">
      <td className="px-2 py-1.5 font-mono text-xs">{cod}</td><td className="max-w-80 truncate px-2 py-1.5">{desc}</td>{extra}
      <td className="px-2 py-1.5 text-right tabular-nums text-suave">{actual ? `S/ ${Number(actual).toFixed(4)}` : "—"}</td>
      <td className="px-2 py-1.5 text-right"><input inputMode="decimal" aria-label={`Costo unitario de ${cod}`} placeholder="S/ 0.00" value={val[cod] ?? ""} onChange={(e) => setVal((v) => ({ ...v, [cod]: e.target.value }))} className={inp} /></td></tr>);
  const th = "bg-grafito px-2 py-2 text-left font-semibold text-white";
  return (
    <div className="flex flex-col gap-5">
      <section className="rounded-xl bg-tarjeta p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="font-semibold">Carga masiva</h2><p className="text-sm text-suave">Excel o CSV con columnas <b>cod_alternat</b> y <b>costo_unitario</b>. Descarga la lista de pendientes, complétala y súbela.</p></div>
          <div className="flex flex-wrap gap-2">
            <button onClick={plantilla} className="flex h-10 items-center gap-2 rounded-lg border border-borde px-4 text-sm font-semibold"><Download size={16} /> Descargar pendientes ({sinCosto.length})</button>
            <label className="flex h-10 cursor-pointer items-center gap-2 rounded-lg bg-marca px-4 text-sm font-semibold text-white"><Upload size={16} /> Subir costos
              <input type="file" accept={ACEPTA} className="sr-only" disabled={p} onChange={(e) => { if (e.target.files?.[0]) subir(e.target.files[0]); e.target.value = ""; }} /></label>
          </div>
        </div>
      </section>
      {(listos.length > 0 || msg) && (
        <div className="sticky top-2 z-10 flex flex-wrap items-center gap-3 rounded-xl border border-marca bg-tarjeta p-3 text-sm shadow">
          {listos.length > 0 && <><span><b>{listos.length}</b> costos por guardar</span>
            <button disabled={p} onClick={() => guardar(listos)} className="h-9 rounded-lg bg-marca px-4 font-semibold text-white">{p ? "Guardando…" : "Guardar"}</button>
            <button onClick={() => setVal({})} className="h-9 rounded-lg border border-borde px-3">Descartar</button></>}
          {msg && <span className={msg.ok ? "text-green-700" : "text-marca"}>{msg.t}</span>}
        </div>)}
      <section className="rounded-xl bg-tarjeta p-5">
        <h2 className="font-semibold text-marca">SKU sin costo unitario que se usan en la app ({fmtNum(sinCosto.length)})</h2>
        <p className="mb-3 text-xs text-suave">Aparecen en la bolsa del año, en búsquedas abiertas, en auditoría de reabasto o en VAS. Mientras no tengan costo, sus diferencias valen S/ 0. Escribe el costo y toca «Guardar».</p>
        {!sinCosto.length ? <p className="text-sm text-green-700">✓ Todos los SKU en uso tienen costo.</p> : (
          <div className="max-h-[560px] overflow-auto"><table className="w-full min-w-[760px] text-sm">
            <thead className="sticky top-0"><tr><th className={th}>SKU</th><th className={th}>Descripción</th><th className={th}>Dónde aparece</th><th className={`${th} text-right`}>Mov.</th><th className={`${th} text-right`}>Actual</th><th className={`${th} text-right`}>Costo unitario</th></tr></thead>
            <tbody>{sinCosto.map((x) => fila(x.cod_alternat, x.descripcion, <><td className="px-2 py-1.5 text-xs text-suave">{x.donde}</td><td className="px-2 py-1.5 text-right tabular-nums">{fmtNum(Number(x.movimientos))}</td></>))}</tbody>
          </table></div>)}
      </section>
      <section className="rounded-xl bg-tarjeta p-5">
        <h2 className="font-semibold">Buscar cualquier producto</h2>
        <p className="mb-3 text-xs text-suave">Para corregir o actualizar el costo de un SKU que ya tiene valor.</p>
        <form onSubmit={(e) => { e.preventDefault(); start(async () => setRes(await buscarProducto(q))); }} className="flex gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Código alterno o descripción (mín. 3 letras)" aria-label="Buscar producto" className="h-10 flex-1 rounded-lg border border-borde bg-tarjeta px-3 text-sm" />
          <button className="flex h-10 items-center gap-2 rounded-lg bg-grafito px-4 text-sm font-semibold text-white"><Search size={15} /> Buscar</button>
        </form>
        {res && (!res.length ? <p className="mt-3 text-sm text-suave">Sin resultados.</p> : (
          <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[640px] text-sm">
            <thead><tr><th className={th}>SKU</th><th className={th}>Descripción</th><th className={`${th} text-right`}>Actual</th><th className={`${th} text-right`}>Nuevo costo</th></tr></thead>
            <tbody>{res.map((x) => fila(x.cod_alternat, x.descripcion, null, x.costo_unitario))}</tbody></table></div>))}
      </section>
    </div>
  );
}
