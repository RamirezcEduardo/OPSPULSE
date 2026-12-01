"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { ACEPTA, leerArchivo } from "@/lib/parsers/archivo";
import { COLS_VAS, mapearVas, type FilaVas } from "@/lib/parsers/vas";
import { fmtNum } from "@/lib/formato";
import { cargarVas } from "./actions";

export function CargarVas() {
  const [prev, setPrev] = useState<{ archivo: string; filas: FilaVas[] } | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [p, start] = useTransition();
  const router = useRouter();
  async function leer(f: File) {
    setMsg(null);
    const filas = await leerArchivo(f);
    const falta = filas.length ? COLS_VAS.filter((c) => !(c in filas[0])) : COLS_VAS;
    if (falta.length) return setMsg({ ok: false, t: `No es el reporte de auditoría VAS. Faltan: ${falta.join(", ")}` });
    setPrev({ archivo: f.name, filas: mapearVas(filas) });
  }
  const dias = prev ? [...new Set(prev.filas.map((x) => x.fecha!.slice(0, 10)))].sort() : [];
  return (
    <section className="rounded-xl bg-tarjeta p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="font-semibold">Cargar auditoría VAS</h2><p className="text-sm text-suave">Reporte del WMS tal cual (CSV o Excel). Se guardan solo LPN, SKU, cantidades, fecha, área y picker; si vuelves a subir el mismo periodo, se actualiza sin duplicar.</p></div>
        <label className="flex h-11 cursor-pointer items-center gap-2 rounded-lg bg-marca px-4 text-sm font-semibold text-white"><Upload size={16} /> Elegir archivo
          <input type="file" accept={ACEPTA} className="sr-only" onChange={(e) => { if (e.target.files?.[0]) leer(e.target.files[0]); e.target.value = ""; }} /></label>
      </div>
      {prev && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-borde p-3 text-sm">
          <span className="font-medium">{prev.archivo}</span><span>{fmtNum(prev.filas.length)} incidencias</span>
          {dias.length > 0 && <span className="text-suave">del {dias[0].split("-").reverse().join("/")} al {dias[dias.length - 1].split("-").reverse().join("/")}</span>}
          <div className="ml-auto flex gap-2">
            <button onClick={() => setPrev(null)} className="h-10 rounded-lg border border-borde px-3">Cancelar</button>
            <button disabled={p} onClick={() => start(async () => { const r = await cargarVas(prev.archivo, prev.filas); setMsg({ ok: r.ok, t: r.mensaje }); if (r.ok) { setPrev(null); router.refresh(); } })}
              className="h-10 rounded-lg bg-marca px-4 font-semibold text-white disabled:opacity-60">{p ? "Cargando…" : "Confirmar carga"}</button>
          </div>
        </div>)}
      {msg && <p role="status" className={`mt-3 text-sm ${msg.ok ? "text-green-700 dark:text-green-400" : "text-marca-oscuro"}`}>{msg.t}</p>}
    </section>
  );
}
