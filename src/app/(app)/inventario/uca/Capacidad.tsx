"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { fmtNum } from "@/lib/formato";
import { guardarCapacidad, quitarCapacidad, type FilaCap } from "./actions";

const color = (p: number | null) => (p == null ? "" : p >= 85 ? "text-red-600" : p >= 70 ? "text-amber-600" : "text-green-700 dark:text-green-400");
const bar = (p: number | null) => (p == null ? "" : p >= 85 ? "bg-red-600" : p >= 70 ? "bg-amber-500" : "bg-green-600");

/** UCA por pasillo y cara con la capacidad sincerada en conteo. Ocupadas = WMS, o el valor manual si se ingresa. */
export function Capacidad({ filas, puede }: { filas: FilaCap[]; puede: boolean }) {
  const [ed, setEd] = useState<Record<string, { capacidad: string; manual: string }>>({});
  const [nuevo, setNuevo] = useState({ pasillo: "", cara: "IMPAR", capacidad: "" });
  const [msg, setMsg] = useState<string | null>(null);
  const [p, start] = useTransition();
  const router = useRouter();
  const k = (f: { pasillo: string; cara: string }) => `${f.pasillo}|${f.cara}`;
  const areas = [...new Set(filas.map((f) => f.area))].sort();
  const sum = (xs: FilaCap[], c: "capacidad" | "ocupadas" | "libres") => xs.reduce((t, x) => t + Number(x[c]), 0);
  const T = { cap: sum(filas, "capacidad"), oc: sum(filas, "ocupadas") };
  const guardar = (f: FilaCap) => { const e = ed[k(f)]; if (!e) return;
    start(async () => { const r = await guardarCapacidad({ pasillo: f.pasillo, cara: f.cara, capacidad: Number(e.capacidad) || 0, ocupadas_manual: e.manual.trim() === "" ? null : Number(e.manual), nota: f.nota });
      if (!r.ok) setMsg(r.mensaje); else { setEd((x) => { const n = { ...x }; delete n[k(f)]; return n; }); router.refresh(); } }); };
  const inp = "h-8 w-20 rounded border border-borde bg-tarjeta px-1 text-right text-sm tabular-nums";
  const th = "bg-grafito px-2 py-2 font-semibold text-white whitespace-nowrap";
  return (
    <section className="rounded-xl bg-tarjeta p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="font-semibold text-marca">UCA por pasillo · capacidad sincerada</h2>
          <p className="text-xs text-suave">Capacidad = ubicaciones reales del conteo por pasillo y cara. Ocupadas = paletas en el WMS por defecto; con «Editar» puedes corregir capacidad y ocupadas (deja ocupadas vacío para volver al WMS).</p></div>
        <div className="grid grid-cols-3 gap-4 text-center text-sm"><div><p className="text-xs text-suave">Capacidad</p><b className="text-lg tabular-nums">{fmtNum(T.cap)}</b></div>
          <div><p className="text-xs text-suave">Ocupadas · libres</p><b className="text-lg tabular-nums">{fmtNum(T.oc)} · <span className="text-green-700">{fmtNum(T.cap - T.oc)}</span></b></div>
          <div><p className="text-xs text-suave">UCA</p><b className={`text-lg tabular-nums ${color(T.cap ? (T.oc / T.cap) * 100 : null)}`}>{T.cap ? ((T.oc / T.cap) * 100).toFixed(2) : "0.00"}%</b></div></div>
      </div>
      <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[860px] text-sm tabular-nums">
        <thead><tr>{["Pasillo", "Cara", "Capacidad", "Ocupadas WMS", "Ocupadas", "Libres", "UCA", "Unidades", ""].map((h, i) => <th key={h + i} className={`${th} ${i < 2 ? "text-left" : "text-right"}`}>{h}</th>)}</tr></thead>
        <tbody>{areas.map((a) => { const xs = filas.filter((f) => f.area === a), cap = sum(xs, "capacidad"), oc = sum(xs, "ocupadas"), u = cap ? (oc / cap) * 100 : null; return [
          <tr key={a} className="bg-grafito/10 font-bold"><td className="px-2 py-1.5" colSpan={2}>{a}</td><td className="px-2 py-1.5 text-right">{fmtNum(cap)}</td><td /><td className="px-2 py-1.5 text-right">{fmtNum(oc)}</td>
            <td className="px-2 py-1.5 text-right text-green-700">{fmtNum(cap - oc)}</td><td className={`px-2 py-1.5 text-right ${color(u)}`}>{u == null ? "—" : `${u.toFixed(2)}%`}</td><td /><td /></tr>,
          ...xs.map((f) => { const e = ed[k(f)]; return (
            <tr key={k(f)} className="border-b border-borde text-right"><td className="px-2 py-1.5 text-left font-semibold">{f.pasillo}</td><td className="px-2 py-1.5 text-left text-xs">{f.cara}</td>
              <td className="px-2 py-1.5">{e ? <input aria-label="Capacidad" inputMode="numeric" value={e.capacidad} onChange={(v) => setEd({ ...ed, [k(f)]: { ...e, capacidad: v.target.value } })} className={inp} /> : fmtNum(f.capacidad)}</td>
              <td className="px-2 py-1.5 text-suave">{fmtNum(f.ocupadas_wms)}</td>
              <td className="px-2 py-1.5 font-semibold">{e ? <input aria-label="Ocupadas" inputMode="numeric" placeholder={String(f.ocupadas_wms)} value={e.manual} onChange={(v) => setEd({ ...ed, [k(f)]: { ...e, manual: v.target.value } })} className={inp} />
                : <span className={f.ocupadas_manual == null ? "" : "text-blue-700"} title={f.ocupadas_manual == null ? "Según WMS" : "Ingresado manualmente"}>{fmtNum(f.ocupadas)}{f.ocupadas_manual != null && <sup className="ml-0.5 text-[10px]">M</sup>}</span>}</td>
              <td className="px-2 py-1.5 text-green-700">{fmtNum(f.libres)}</td>
              <td className="px-2 py-1.5"><span className="flex items-center justify-end gap-2"><i className="block h-2 w-16 overflow-hidden rounded bg-fondo"><i className={`block h-full ${bar(f.uca == null ? null : Number(f.uca))}`} style={{ width: `${Math.min(100, Number(f.uca ?? 0))}%` }} /></i><b className={color(f.uca == null ? null : Number(f.uca))}>{f.uca == null ? "—" : `${Number(f.uca).toFixed(2)}%`}</b></span></td>
              <td className="px-2 py-1.5 text-suave">{fmtNum(Number(f.unidades))}</td>
              <td className="px-2 py-1.5 whitespace-nowrap">{puede && (e ? <><button disabled={p} onClick={() => guardar(f)} className="text-xs font-semibold text-green-700">Guardar</button> <button onClick={() => setEd((x) => { const n = { ...x }; delete n[k(f)]; return n; })} className="ml-2 text-xs text-suave">Cancelar</button></>
                : <><button onClick={() => setEd({ ...ed, [k(f)]: { capacidad: String(f.capacidad), manual: f.ocupadas_manual == null ? "" : String(f.ocupadas_manual) } })} className="text-xs font-semibold text-marca">Editar</button>
                  <button aria-label={`Quitar ${f.pasillo} ${f.cara}`} onClick={() => start(async () => { await quitarCapacidad(f.pasillo, f.cara); router.refresh(); })} className="ml-2 align-middle text-suave hover:text-red-600"><Trash2 size={13} /></button></>)}</td></tr>); })]; })}</tbody>
      </table></div>
      {puede && (
        <div className="mt-3 flex flex-wrap items-end gap-2 text-sm">
          <label className="flex flex-col gap-1 text-xs text-suave">Pasillo<input value={nuevo.pasillo} onChange={(e) => setNuevo({ ...nuevo, pasillo: e.target.value })} placeholder="DA-06" className="h-9 w-24 rounded-lg border border-borde bg-tarjeta px-2 text-sm text-texto" /></label>
          <label className="flex flex-col gap-1 text-xs text-suave">Cara<select value={nuevo.cara} onChange={(e) => setNuevo({ ...nuevo, cara: e.target.value })} className="h-9 rounded-lg border border-borde bg-tarjeta px-2 text-sm text-texto"><option>IMPAR</option><option>PAR</option><option>TODO</option></select></label>
          <label className="flex flex-col gap-1 text-xs text-suave">Capacidad<input inputMode="numeric" value={nuevo.capacidad} onChange={(e) => setNuevo({ ...nuevo, capacidad: e.target.value })} className="h-9 w-24 rounded-lg border border-borde bg-tarjeta px-2 text-sm text-texto" /></label>
          <button disabled={p || !nuevo.pasillo || !nuevo.capacidad} onClick={() => start(async () => { const r = await guardarCapacidad({ pasillo: nuevo.pasillo, cara: nuevo.cara, capacidad: Number(nuevo.capacidad), ocupadas_manual: null, nota: null }); if (!r.ok) setMsg(r.mensaje); else { setNuevo({ pasillo: "", cara: "IMPAR", capacidad: "" }); setMsg(null); router.refresh(); } })}
            className="flex h-9 items-center gap-1 rounded-lg bg-marca px-3 font-semibold text-white disabled:opacity-40"><Plus size={15} /> Agregar pasillo</button>
          {msg && <span className="text-marca">{msg}</span>}
        </div>)}
    </section>
  );
}
