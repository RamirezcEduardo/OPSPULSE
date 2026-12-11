"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, ChevronRight } from "lucide-react";
import { fmtNum } from "@/lib/formato";
import { guardarCapacidad, quitarCapacidad, type FilaCap } from "./actions";

const color = (p: number | null) => (p == null ? "text-suave" : p >= 85 ? "text-red-600" : p >= 70 ? "text-amber-600" : "text-green-700 dark:text-green-400");
const bar = (p: number | null) => (p == null ? "" : p >= 85 ? "bg-red-600" : p >= 70 ? "bg-amber-500" : "bg-green-600");
const pc = (o: number, c: number) => (c ? (o / c) * 100 : null);
type Ed = { capacidad: string; manual: string; a120: string; a180: string };
type K = "capacidad" | "ocupadas" | "ocupadas_wms" | "unidades" | "oc_120" | "oc_180" | "ubis_120" | "ubis_180";
/** Suma; para las alturas manuales devuelve null si alguna cara no tiene dato */
const sm = (xs: FilaCap[], c: K) => (xs.some((x) => x[c] == null && x.capacidad > 0) ? null : xs.reduce((t, x) => t + Number(x[c]), 0));

function Uca({ o, c }: { o: number; c: number }) {
  const p = pc(o, c);
  return <span className="flex items-center justify-end gap-2"><i className="block h-2 w-16 overflow-hidden rounded bg-fondo"><i className={`block h-full ${bar(p)}`} style={{ width: `${Math.min(100, p ?? 0)}%` }} /></i><b className={color(p)}>{p == null ? "—" : `${p.toFixed(2)}%`}</b></span>;
}
/** Por cada altura: ubicaciones · ocupadas · libres */
function Alt({ a, b, cap, oa, ob, ea, eb }: { a: number | null; b: number | null; cap: number; oa: number | null; ob: number | null; ea?: ReactNode; eb?: ReactNode }) {
  const mal = a != null && b != null && a + b !== cap;
  const grupo = (u: number | null, o: number | null, ed: ReactNode, aviso: boolean, borde: string) => (<>
    <td className={`px-2 py-1.5 ${borde}`}>{ed ?? (u == null ? <span className="text-suave">—</span> : <b className="text-violet-700 dark:text-violet-400">{fmtNum(u)}{aviso && <span title="1.20 + 1.80 no suma la capacidad" className="ml-1 text-amber-600">⚠</span>}</b>)}</td>
    <td className="px-2 py-1.5">{o == null ? "—" : fmtNum(o)}</td>
    <td className="px-2 py-1.5">{u == null || o == null ? <span className="text-suave">—</span> : u - o < 0 ? <span className="font-semibold text-red-600" title="Más ocupadas que ubicaciones de esta altura">−{fmtNum(o - u)}</span> : <span className="font-semibold text-green-700 dark:text-green-400">{fmtNum(u - o)}</span>}</td></>);
  return (<>{grupo(a, oa, ea, false, "border-l border-borde")}{grupo(b, ob, eb, mal, "border-l border-borde")}</>);
}

/** UCA por pasillo y cara con la capacidad sincerada. Ocupadas = WMS, o el valor manual si se ingresa. */
export function Capacidad({ filas, puede }: { filas: FilaCap[]; puede: boolean }) {
  const [ed, setEd] = useState<Record<string, Ed>>({});
  const [abiertos, setAbiertos] = useState<Set<string>>(new Set());
  const [nuevo, setNuevo] = useState({ pasillo: "", cara: "IMPAR", capacidad: "" });
  const [msg, setMsg] = useState<string | null>(null);
  const [p, start] = useTransition();
  const router = useRouter();
  const k = (f: { pasillo: string; cara: string }) => `${f.pasillo}|${f.cara}`;
  const num = (v: string) => (v.trim() === "" ? null : Number(v));
  const areas = [...new Set(filas.map((f) => f.area))].sort();
  const T = { cap: sm(filas, "capacidad") ?? 0, oc: sm(filas, "ocupadas") ?? 0 };
  // Resumen por altura: capacidad que ingresa el usuario; ocupadas del WMS según la altura de cada ubicación
  const alt = (["120", "180"] as const).map((h) => {
    const cap = filas.reduce((t, x) => t + Number(x[`ubis_${h}`] ?? 0), 0), oc = filas.reduce((t, x) => t + Number(x[`oc_${h}`] ?? 0), 0);
    return { h: h === "120" ? "1.20 m" : "1.80 m", cap, oc, faltan: filas.filter((x) => x[`ubis_${h}`] == null && x.capacidad > 0).length };
  });
  const cancelar = (f: FilaCap) => setEd((x) => { const n = { ...x }; delete n[k(f)]; return n; });
  const guardar = (f: FilaCap) => { const e = ed[k(f)]; if (!e) return;
    start(async () => { const r = await guardarCapacidad({ pasillo: f.pasillo, cara: f.cara, capacidad: Number(e.capacidad) || 0, ubis_120: num(e.a120), ubis_180: num(e.a180), ocupadas_manual: num(e.manual), nota: f.nota });
      if (!r.ok) setMsg(r.mensaje); else { cancelar(f); router.refresh(); } }); };
  const toggle = (pas: string) => setAbiertos((s) => { const n = new Set(s); if (n.has(pas)) n.delete(pas); else n.add(pas); return n; });
  const inp = "h-8 w-20 rounded border border-borde bg-tarjeta px-1 text-right text-sm tabular-nums";
  const th = "bg-grafito px-2 py-2 font-semibold text-white whitespace-nowrap";
  const campo = (f: FilaCap, e: Ed, c: keyof Ed, label: string, ph?: string) =>
    <input aria-label={label} inputMode="numeric" placeholder={ph} value={e[c]} onChange={(v) => setEd({ ...ed, [k(f)]: { ...e, [c]: v.target.value } })} className={inp} />;
  return (
    <section className="rounded-xl bg-tarjeta p-5">
      <h2 className="font-semibold text-marca">UCA por pasillo · capacidad sincerada</h2>
      <p className="text-xs text-suave">Toca un pasillo para ver sus caras IMPAR / PAR. Con «Editar» en cada cara corriges capacidad, ubicaciones de 1.20 m y 1.80 m, y ocupadas (vacío = según WMS).</p>
      <div className="mt-3 flex flex-wrap gap-8 text-sm">
        <div><p className="text-xs text-suave">Capacidad</p><b className="text-xl tabular-nums">{fmtNum(T.cap)}</b></div>
        <div><p className="text-xs text-suave">Ocupadas · libres</p><b className="text-xl tabular-nums">{fmtNum(T.oc)} · <span className="text-green-700 dark:text-green-400">{fmtNum(T.cap - T.oc)}</span></b></div>
        <div><p className="text-xs text-suave">UCA</p><b className={`text-xl tabular-nums ${color(pc(T.oc, T.cap))}`}>{(pc(T.oc, T.cap) ?? 0).toFixed(2)}%</b></div>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {alt.map((a) => { const u = a.cap ? pc(a.oc, a.cap) : null; return (
          <div key={a.h} className="rounded-lg border border-borde border-l-4 border-l-violet-600 px-4 py-2.5">
            <p className="text-sm">Ubicaciones de <b>{a.h}</b>{a.faltan > 0 && <span className="ml-2 text-xs text-amber-600">faltan {a.faltan} caras por ingresar</span>}</p>
            <div className="mt-1 flex flex-wrap gap-6 tabular-nums">
              {[["Capacidad", a.cap ? fmtNum(a.cap) : "—", ""], ["Ocupadas", fmtNum(a.oc), ""], ["Libres", a.cap ? fmtNum(a.cap - a.oc) : "—", "text-green-700 dark:text-green-400"], ["UCA", u == null ? "—" : `${u.toFixed(2)}%`, color(u)]].map(([t, v, c]) =>
                <span key={t} className="flex flex-col"><small className="text-xs text-suave">{t}</small><b className={`text-lg ${c}`}>{v}</b></span>)}
            </div>
            <i className="mt-2 block h-1.5 overflow-hidden rounded bg-fondo"><i className={`block h-full ${bar(u)}`} style={{ width: `${Math.min(100, u ?? 0)}%` }} /></i>
          </div>); })}
      </div>
      <p className="mt-1 text-xs text-suave">Ocupadas por altura: stock del WMS con la altura sincerada de cada tramo (o la del maestro donde no hay dato); no incluye las ocupadas ingresadas a mano. En la tabla, cada altura tiene sus ubicaciones, ocupadas y libres.</p>
      <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[1180px] text-sm tabular-nums">
        <thead>
          <tr>{["Pasillo", "Cara", "Capacidad"].map((h, i) => <th key={h} rowSpan={2} className={`${th} ${i < 2 ? "text-left" : "text-right"}`}>{h}</th>)}
            <th colSpan={3} className={`${th} border-l border-white/20 text-center`}>1.20 m</th><th colSpan={3} className={`${th} border-l border-white/20 text-center`}>1.80 m</th>
            {["Ocupadas WMS", "Ocupadas", "Libres", "UCA", "Unidades", ""].map((h, i) => <th key={h + i} rowSpan={2} className={`${th} text-right`}>{h}</th>)}</tr>
          <tr>{["Ubis", "Ocup.", "Libres", "Ubis", "Ocup.", "Libres"].map((h, i) => <th key={i} className={`${th} py-1 text-right text-xs ${i % 3 === 0 ? "border-l border-white/20" : ""}`}>{h}</th>)}</tr></thead>
        <tbody>{areas.map((a) => {
          const xs = filas.filter((f) => f.area === a), cap = sm(xs, "capacidad") ?? 0, oc = sm(xs, "ocupadas") ?? 0;
          const pas = [...new Set(xs.map((x) => x.pasillo))];
          return [
            <tr key={a} className="bg-grafito/10 text-right font-bold"><td className="px-2 py-1.5 text-left" colSpan={2}>{a}</td><td className="px-2 py-1.5">{fmtNum(cap)}</td><Alt a={sm(xs, "ubis_120")} b={sm(xs, "ubis_180")} cap={cap} oa={sm(xs, "oc_120")} ob={sm(xs, "oc_180")} /><td /><td className="px-2 py-1.5">{fmtNum(oc)}</td>
              <td className="px-2 py-1.5 text-green-700 dark:text-green-400">{fmtNum(cap - oc)}</td><td className="px-2 py-1.5"><Uca o={oc} c={cap} /></td><td /><td /></tr>,
            ...pas.flatMap((ps) => {
              const cs = xs.filter((x) => x.pasillo === ps), c1 = sm(cs, "capacidad") ?? 0, o1 = sm(cs, "ocupadas") ?? 0, ab = abiertos.has(ps);
              return [
                <tr key={ps} onClick={() => toggle(ps)} className="cursor-pointer border-b border-borde text-right hover:bg-marca/5">
                  <td className="px-2 py-1.5 text-left font-bold"><ChevronRight size={14} className={`mr-1 inline text-suave transition-transform ${ab ? "rotate-90" : ""}`} />{ps}</td>
                  <td className="px-2 py-1.5 text-left text-xs text-suave">{cs.map((x) => x.cara).join(" · ")}</td>
                  <td className="px-2 py-1.5">{fmtNum(c1)}</td><Alt a={sm(cs, "ubis_120")} b={sm(cs, "ubis_180")} cap={c1} oa={sm(cs, "oc_120")} ob={sm(cs, "oc_180")} />
                  <td className="px-2 py-1.5 text-suave">{fmtNum(sm(cs, "ocupadas_wms") ?? 0)}</td><td className="px-2 py-1.5 font-semibold">{fmtNum(o1)}</td>
                  <td className="px-2 py-1.5 text-green-700 dark:text-green-400">{fmtNum(c1 - o1)}</td><td className="px-2 py-1.5"><Uca o={o1} c={c1} /></td>
                  <td className="px-2 py-1.5 text-suave">{fmtNum(sm(cs, "unidades") ?? 0)}</td><td /></tr>,
                ...(ab ? cs.map((f) => { const e = ed[k(f)]; return (
                  <tr key={k(f)} className="border-b border-borde bg-fondo/50 text-right text-[13px]">
                    <td className="py-1.5 pl-8 pr-2 text-left text-suave">{f.pasillo}</td><td className="px-2 py-1.5 text-left text-xs">{f.cara}</td>
                    <td className="px-2 py-1.5">{e ? campo(f, e, "capacidad", "Capacidad") : fmtNum(f.capacidad)}</td>
                    <Alt a={f.ubis_120} b={f.ubis_180} cap={f.capacidad} oa={f.oc_120} ob={f.oc_180} ea={e && campo(f, e, "a120", "Ubicaciones de 1.20 m", "—")} eb={e && campo(f, e, "a180", "Ubicaciones de 1.80 m", "—")} />
                    <td className="px-2 py-1.5 text-suave">{fmtNum(f.ocupadas_wms)}</td>
                    <td className="px-2 py-1.5 font-semibold">{e ? campo(f, e, "manual", "Ocupadas", String(f.ocupadas_wms))
                      : <span className={f.ocupadas_manual == null ? "" : "text-blue-700"} title={f.ocupadas_manual == null ? "Según WMS" : "Ingresado manualmente"}>{fmtNum(f.ocupadas)}{f.ocupadas_manual != null && <sup className="ml-0.5 text-[10px]">M</sup>}</span>}</td>
                    <td className="px-2 py-1.5 text-green-700 dark:text-green-400">{fmtNum(f.libres)}</td>
                    <td className="px-2 py-1.5"><Uca o={f.ocupadas} c={f.capacidad} /></td>
                    <td className="px-2 py-1.5 text-suave">{fmtNum(Number(f.unidades))}</td>
                    <td className="whitespace-nowrap px-2 py-1.5">{puede && (e ? <><button disabled={p} onClick={() => guardar(f)} className="text-xs font-semibold text-green-700">Guardar</button><button onClick={() => cancelar(f)} className="ml-2 text-xs text-suave">Cancelar</button></>
                      : <><button onClick={() => setEd({ ...ed, [k(f)]: { capacidad: String(f.capacidad), manual: f.ocupadas_manual == null ? "" : String(f.ocupadas_manual), a120: f.ubis_120 == null ? "" : String(f.ubis_120), a180: f.ubis_180 == null ? "" : String(f.ubis_180) } })} className="text-xs font-semibold text-marca">Editar</button>
                        <button aria-label={`Quitar ${f.pasillo} ${f.cara}`} onClick={() => { if (window.confirm(`¿Quitar ${f.pasillo} ${f.cara}?`)) start(async () => { await quitarCapacidad(f.pasillo, f.cara); router.refresh(); }); }} className="ml-2 align-middle text-suave hover:text-red-600"><Trash2 size={13} /></button></>)}</td>
                  </tr>); }) : []),
              ];
            }),
          ];
        })}</tbody>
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
