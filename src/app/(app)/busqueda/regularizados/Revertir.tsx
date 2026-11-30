"use client";

import { useState, useTransition } from "react";
import { revertirAjuste, revertirRecuperacion } from "./actions";

export function Revertir({ id, lpn, tipo = "ajuste" }: { id: number; lpn: string; tipo?: "ajuste" | "recuperado" }) {
  const [c, setC] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [p, start] = useTransition();
  if (msg) return <span className="text-xs text-marca">{msg}</span>;
  return c ? (
    <span className="flex items-center gap-1.5 text-xs">¿Revertir {lpn}?
      <button disabled={p} onClick={() => start(async () => { const r = tipo === "ajuste" ? await revertirAjuste(id) : await revertirRecuperacion(id); if (!r.ok) setMsg(r.mensaje); })} className="rounded bg-marca px-2 py-1 font-semibold text-white">{p ? "…" : "Sí"}</button>
      <button onClick={() => setC(false)} className="rounded border border-borde px-2 py-1">No</button></span>
  ) : <button onClick={() => setC(true)} className="rounded-lg border border-borde px-3 py-1 text-xs font-semibold hover:border-marca hover:text-marca">Revertir</button>;
}
