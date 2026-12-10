"use client";

import { useState, useTransition } from "react";
import { Search } from "lucide-react";
import { activarCliente, consultarRuc, guardarCliente } from "./actions";

const vacio = { ruc: "", razon_social: "", nombre_corto: "", estado: null as string | null, condicion: null as string | null, direccion: null as string | null };
export function NuevoCliente() {
  const [c, setC] = useState(vacio);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [p, start] = useTransition();
  const campo = "h-10 rounded-lg border border-borde bg-tarjeta px-3 text-sm";
  return (
    <section className="rounded-xl bg-tarjeta p-5">
      <h2 className="mb-3 font-semibold">Agregar cliente</h2>
      <div className="grid gap-3 md:grid-cols-[220px_1fr_220px]">
        <label className="flex flex-col gap-1 text-sm">RUC
          <span className="flex gap-2"><input inputMode="numeric" maxLength={11} value={c.ruc} onChange={(e) => setC({ ...c, ruc: e.target.value.replace(/\D/g, "") })} className={`${campo} w-full`} placeholder="20XXXXXXXXX" />
            <button type="button" disabled={p || c.ruc.length !== 11} title="Consultar en SUNAT" onClick={() => start(async () => { const r = await consultarRuc(c.ruc); if (r.ok && r.datos) { setC({ ...c, ...r.datos }); setMsg(null); } else setMsg({ ok: false, t: r.mensaje }); })}
              className="flex h-10 items-center gap-1 rounded-lg bg-grafito px-3 text-sm font-semibold text-white disabled:opacity-40"><Search size={15} /> SUNAT</button></span></label>
        <label className="flex flex-col gap-1 text-sm">Razón social<input value={c.razon_social} onChange={(e) => setC({ ...c, razon_social: e.target.value })} className={campo} /></label>
        <label className="flex flex-col gap-1 text-sm">Nombre corto (opcional)<input value={c.nombre_corto} onChange={(e) => setC({ ...c, nombre_corto: e.target.value })} className={campo} placeholder="ej. CD11 FP MAYORISTA" /></label>
      </div>
      {(c.estado || c.direccion) && <p className="mt-2 text-xs text-suave">SUNAT: <b>{c.estado ?? "—"}</b> · <b>{c.condicion ?? "—"}</b>{c.direccion ? ` · ${c.direccion}` : ""}</p>}
      <div className="mt-3 flex items-center gap-3">
        <button disabled={p} onClick={() => start(async () => { const r = await guardarCliente(c); setMsg({ ok: r.ok, t: r.mensaje }); if (r.ok) setC(vacio); })} className="h-10 rounded-lg bg-marca px-5 text-sm font-semibold text-white disabled:opacity-60">Guardar cliente</button>
        {msg && <p role="status" className={`text-sm ${msg.ok ? "text-green-700" : "text-marca"}`}>{msg.t}</p>}
      </div>
    </section>
  );
}
export function Activo({ ruc, activo }: { ruc: string; activo: boolean }) {
  const [p, start] = useTransition();
  return <button disabled={p} onClick={() => start(async () => { await activarCliente(ruc, !activo); })} className={`rounded-full px-3 py-1 text-xs font-semibold ${activo ? "bg-green-100 text-green-800" : "bg-neutral-200 text-neutral-700"}`}>{activo ? "Activo" : "Inactivo"}</button>;
}
