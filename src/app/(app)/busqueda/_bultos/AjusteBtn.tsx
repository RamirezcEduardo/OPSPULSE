"use client";

import { useState, useTransition } from "react";

/** Botón «Pasar a ajuste»: pide confirmación y un motivo opcional; el bulto sale de pendientes. */
export function AjusteBtn({ lpn, onOk }: { lpn: string; onOk: (comentario: string) => Promise<{ ok: boolean; mensaje: string }> }) {
  const [abierto, setAbierto] = useState(false);
  const [c, setC] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pend, start] = useTransition();
  if (!abierto) return (
    <button onClick={() => setAbierto(true)} className="absolute bottom-3 right-3 rounded-lg border border-borde bg-tarjeta px-3 py-1 text-xs font-semibold text-suave hover:border-marca hover:text-marca">Pasar a ajuste</button>);
  return (
    <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center gap-2 rounded-lg border border-marca bg-tarjeta p-2 text-xs shadow">
      <span className="font-semibold">¿Pasar {lpn} a ajuste?</span>
      <input value={c} onChange={(e) => setC(e.target.value)} placeholder="Motivo (opcional)" aria-label="Motivo del ajuste" className="h-8 min-w-0 flex-1 rounded border border-borde bg-tarjeta px-2" />
      <button disabled={pend} onClick={() => start(async () => { const r = await onOk(c); if (!r.ok) setErr(r.mensaje); })} className="h-8 rounded bg-marca px-3 font-semibold text-white">{pend ? "…" : "Sí, ajuste"}</button>
      <button onClick={() => { setAbierto(false); setErr(null); }} className="h-8 rounded border border-borde px-2">No</button>
      {err && <span className="basis-full text-marca">{err}</span>}
    </div>);
}
