"use client";

import { useMemo, useState, useTransition } from "react";
import { Hand, Shuffle } from "lucide-react";
import { programarActivos } from "./actions";

type F = { id: number; fecha: string; ubicacion: string; cod_alternat: string; descripcion: string | null; area: string | null; usuario_reabasto: string | null; auditor_id: string | null; validado_en: string | null };
type Aud = { id: string; nombre: string };

/** Programación diaria: un área, auditores elegidos, N ubicaciones al azar por auditor. Lo no programado se limpia al confirmar. */
export function Programar({ filas, auditores }: { filas: F[]; auditores: Aud[] }) {
  const libres = useMemo(() => filas.filter((f) => !f.auditor_id && !f.validado_en), [filas]);
  const areas = useMemo(() => [...new Set(libres.map((f) => f.area ?? "Sin área"))].sort(), [libres]);
  const [area, setArea] = useState(areas[0] ?? "");
  const [auds, setAuds] = useState<Set<string>>(new Set());
  const [n, setN] = useState(20);
  const [plan, setPlan] = useState<Map<number, string> | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [confirmar, setConfirmar] = useState(false);
  const [buscar, setBuscar] = useState("");
  const [pend, start] = useTransition();
  if (!libres.length) return null;
  const delArea = libres.filter((f) => (f.area ?? "Sin área") === area);
  const nombre = new Map(auditores.map((a) => [a.id, a.nombre]));
  function generar() {
    const ids = [...auds], pool = [...delArea].sort(() => Math.random() - 0.5), m = new Map<number, string>();
    ids.forEach((a, i) => pool.slice(i * n, (i + 1) * n).forEach((f) => m.set(f.id, a)));
    setPlan(m); setMsg(null); setConfirmar(false);
  }
  const elegidas = plan ? delArea.filter((f) => plan.has(f.id)) : [];
  const fuera = plan ? delArea.filter((f) => !plan.has(f.id)) : [];
  const porAud = (a: string) => elegidas.filter((f) => plan?.get(f.id) === a).length;
  const mover = (id: number, a: string) => setPlan((p) => { const m = new Map(p); if (a) m.set(id, a); else m.delete(id); return m; });
  const fechas = [...new Set(libres.map((f) => f.fecha))];
  const sel = "h-10 rounded-lg border border-borde bg-tarjeta px-2 text-sm";
  return (
    <section className="rounded-xl bg-tarjeta p-5">
      <h2 className="font-semibold">Programar auditoría</h2>
      <p className="text-sm text-suave">Elige el área y los auditores. El sistema reparte ubicaciones al azar (por defecto 20 por auditor) y puedes cambiarlas antes de confirmar. Al confirmar, las ubicaciones que no quedaron programadas (otras áreas y sobrantes) se borran para no cargar la base.</p>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs text-suave">Área
          <select value={area} onChange={(e) => { setArea(e.target.value); setPlan(null); }} className={sel}>{areas.map((a) => <option key={a} value={a}>{a} · {libres.filter((f) => (f.area ?? "Sin área") === a).length} ubic.</option>)}</select></label>
        <label className="flex flex-col gap-1 text-xs text-suave">Ubicaciones por auditor
          <input type="number" min={1} max={200} value={n} onChange={(e) => { setN(Math.max(1, Number(e.target.value) || 1)); setPlan(null); }} className={`${sel} w-28`} /></label>
        <div className="flex flex-col gap-1 text-xs text-suave">Auditores
          <div className="flex flex-wrap gap-1.5">{auditores.map((a) => { const on = auds.has(a.id); return (
            <button key={a.id} type="button" aria-pressed={on} onClick={() => { setAuds((s) => { const x = new Set(s); if (on) x.delete(a.id); else x.add(a.id); return x; }); setPlan(null); }}
              className={`h-10 rounded-lg border px-3 text-sm font-semibold ${on ? "border-marca bg-marca text-white" : "border-borde text-texto"}`}>{on ? "✓ " : ""}{a.nombre}</button>); })}</div></div>
        <button disabled={!auds.size || !delArea.length} onClick={generar} className="flex h-10 items-center gap-2 rounded-lg bg-marca px-4 text-sm font-semibold text-white disabled:opacity-40"><Shuffle size={16} /> {plan ? "Volver a sortear" : "Generar al azar"}</button>
        <button disabled={!auds.size || !delArea.length} onClick={() => { setPlan(new Map()); setMsg(null); setConfirmar(false); }} className="flex h-10 items-center gap-2 rounded-lg border border-marca px-4 text-sm font-semibold text-marca disabled:opacity-40"><Hand size={16} /> Elegir a mano</button>
      </div>
      {auds.size > 0 && auds.size * n > delArea.length && <p className="mt-2 text-xs text-marca">{area} tiene {delArea.length} ubicaciones; no alcanza para {n} por auditor. Se repartirán las que hay.</p>}
      {plan && (<>
        <div className="mt-4 flex flex-wrap gap-2 text-sm">{[...auds].map((a) => <span key={a} className="rounded-lg border border-borde px-3 py-1.5"><b>{nombre.get(a)}</b> · {porAud(a)} ubicaciones</span>)}
          <span className="rounded-lg bg-fondo px-3 py-1.5 text-suave">{fuera.length} de {area} quedan fuera</span></div>
        <input value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Filtrar por ubicación, SKU, descripción o reabastecedor" aria-label="Filtrar ubicaciones"
          className="mt-3 h-10 w-full rounded-lg border border-borde bg-tarjeta px-3 text-sm" />
        <p className="mt-1 text-xs text-suave">En cada fila elige el auditor; «— No programar —» la deja fuera. Puedes combinar: sortear y luego cambiar a mano.</p>
        <div className="mt-2 max-h-96 overflow-auto"><table className="w-full min-w-[720px] text-sm">
          <thead className="sticky top-0 bg-tarjeta text-left text-suave"><tr>{["Activo", "SKU", "Descripción", "Reabasteció", "Auditor"].map((h) => <th key={h} className="border-b border-borde px-2 py-2 font-medium">{h}</th>)}</tr></thead>
          <tbody>{[...elegidas.sort((a, b) => (plan.get(a.id) ?? "").localeCompare(plan.get(b.id) ?? "") || a.ubicacion.localeCompare(b.ubicacion)), ...fuera].filter((f) => !buscar.trim() || `${f.ubicacion} ${f.cod_alternat} ${f.descripcion ?? ""} ${f.usuario_reabasto ?? ""}`.toLowerCase().includes(buscar.trim().toLowerCase())).map((f) => (
            <tr key={f.id} className={`border-b border-borde ${plan.has(f.id) ? "" : "opacity-50"}`}>
              <td className="px-2 py-1.5 font-mono text-xs">{f.ubicacion}</td><td className="px-2 py-1.5">{f.cod_alternat}</td><td className="max-w-56 truncate px-2 py-1.5">{f.descripcion}</td><td className="px-2 py-1.5">{f.usuario_reabasto}</td>
              <td className="px-2 py-1.5"><select aria-label={`Auditor de ${f.ubicacion}`} value={plan.get(f.id) ?? ""} onChange={(e) => mover(f.id, e.target.value)} className="h-8 rounded border border-borde bg-tarjeta px-1 text-sm">
                <option value="">— No programar —</option>{[...auds].map((a) => <option key={a} value={a}>{nombre.get(a)}</option>)}</select></td></tr>))}</tbody>
        </table></div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {!confirmar ? <button disabled={!elegidas.length} onClick={() => setConfirmar(true)} className="h-10 rounded-lg bg-marca px-4 text-sm font-semibold text-white disabled:opacity-40">Confirmar programación ({elegidas.length})</button> : (<>
            <span className="text-sm">Se asignarán {elegidas.length} ubicaciones y se borrarán las {libres.length - elegidas.length} restantes sin programar (todas las áreas). ¿Continuar?</span>
            <button disabled={pend} onClick={() => start(async () => {
              const p: Record<string, number[]> = {}; elegidas.forEach((f) => { const a = plan.get(f.id)!; (p[a] ??= []).push(f.id); });
              const r = await programarActivos(p, fechas); setMsg({ ok: r.ok, t: r.mensaje }); if (r.ok) { setPlan(null); setConfirmar(false); }
            })} className="h-10 rounded-lg bg-marca px-4 text-sm font-semibold text-white">{pend ? "Guardando…" : "Sí, confirmar"}</button>
            <button onClick={() => setConfirmar(false)} className="h-10 rounded-lg border border-borde px-3 text-sm">No</button></>)}
        </div>
      </>)}
      {msg && <p role="status" className={`mt-2 text-sm ${msg.ok ? "text-green-700 dark:text-green-400" : "text-marca-oscuro"}`}>{msg.t}</p>}
    </section>
  );
}
