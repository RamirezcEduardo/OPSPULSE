"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { ACEPTA, leerArchivo } from "@/lib/parsers/archivo";
import { COLS_VAS_LINEA, compactarVasLinea, mapearVasLinea, type FilaVasLinea } from "@/lib/parsers/vasLinea";
import { fmtNum } from "@/lib/formato";
import { cargarVasLinea } from "./actions";

export function CargarVasLinea() {
  const [prev, setPrev] = useState<{ archivo: string; filas: FilaVasLinea[] } | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [p, start] = useTransition();
  const router = useRouter();
  async function leer(f: File) {
    setMsg(null);
    const filas = await leerArchivo(f);
    const falta = filas.length ? COLS_VAS_LINEA.filter((c) => !(c in filas[0])) : COLS_VAS_LINEA;
    if (falta.length) return setMsg({ ok: false, t: `No es el reporte de auditoría LPN del WMS. Faltan: ${falta.join(", ")}` });
    setPrev({ archivo: f.name, filas: mapearVasLinea(filas) });
  }
  const dias = prev ? [...new Set(prev.filas.map((x) => x.fecha!.slice(0, 10)))].sort() : [];
  return (
    <section className="rounded-xl bg-tarjeta p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="font-semibold">Cargar auditoría de LPN (todas las líneas)</h2><p className="text-sm text-suave">Reporte del WMS tal cual. Se guardan solo LPN, ola, auditor, picker, SKU, cantidades, fecha y ubicación; si subes el mismo periodo, se actualiza sin duplicar.</p></div>
        <label className="flex h-11 cursor-pointer items-center gap-2 rounded-lg bg-marca px-4 text-sm font-semibold text-white"><Upload size={16} /> Elegir archivo
          <input type="file" accept={ACEPTA} className="sr-only" onChange={(e) => { if (e.target.files?.[0]) leer(e.target.files[0]); e.target.value = ""; }} /></label>
      </div>
      {prev && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-borde p-3 text-sm">
          <span className="font-medium">{prev.archivo}</span><span>{fmtNum(prev.filas.length)} líneas · {fmtNum(new Set(prev.filas.map((x) => x.nro_lpn)).size)} bansas</span>
          {dias.length > 0 && <span className="text-suave">del {dias[0].split("-").reverse().join("/")} al {dias[dias.length - 1].split("-").reverse().join("/")}</span>}
          <div className="ml-auto flex gap-2">
            <button onClick={() => setPrev(null)} className="h-10 rounded-lg border border-borde px-3">Cancelar</button>
            <button disabled={p} onClick={() => start(async () => { const T = 5000, bloques: FilaVasLinea[][] = []; for (let i = 0; i < prev.filas.length; i += T) bloques.push(prev.filas.slice(i, i + T));
              let n = 0, sig = 0, err = ""; setMsg({ ok: true, t: `Cargando 0 de ${fmtNum(prev.filas.length)}…` });
              // 3 envíos en paralelo: más rápido sin pasar el límite de tamaño
              await Promise.all([0, 1, 2].map(async () => { while (!err && sig < bloques.length) { const b = bloques[sig++]; const r = await cargarVasLinea(compactarVasLinea(b)); if (!r.ok) { err = r.mensaje; return; } n += b.length; setMsg({ ok: true, t: `Cargando ${fmtNum(n)} de ${fmtNum(prev.filas.length)}…` }); } }));
              if (err) return setMsg({ ok: false, t: err });
              setMsg({ ok: true, t: `${fmtNum(n)} líneas cargadas ✓` }); setPrev(null); router.refresh(); })}
              className="h-10 rounded-lg bg-marca px-4 font-semibold text-white disabled:opacity-60">{p ? "Cargando…" : "Confirmar carga"}</button>
          </div>
        </div>)}
      {msg && <p role="status" className={`mt-3 text-sm ${msg.ok ? "text-green-700 dark:text-green-400" : "text-marca-oscuro"}`}>{msg.t}</p>}
    </section>
  );
}
