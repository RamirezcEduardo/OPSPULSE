"use client";

import { useState, useTransition } from "react";
import { History } from "lucide-react";
import { ACEPTA, leerArchivo } from "@/lib/parsers/archivo";
import { fmtNum } from "@/lib/formato";
import { cargarHistorial } from "./actions";

const COLS = ["fecha", "area", "hora", "picker", "lpn", "lineas", "und_asig", "und_emp"];

/** Carga el resumen histórico (día × área × hora × picker). Solo admin. */
export function CargarHistorial() {
  const [prev, setPrev] = useState<{ archivo: string; f: (string | number)[][]; dias: string[]; lin: number } | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [p, start] = useTransition();
  async function leer(file: File) {
    setMsg(null);
    const rs = await leerArchivo(file);
    const falta = rs.length ? COLS.filter((c) => !(c in rs[0])) : COLS;
    if (falta.length) return setMsg({ ok: false, t: `No es el resumen de historial. Faltan: ${falta.join(", ")}` });
    const f = rs.filter((r) => /^\d{4}-\d{2}-\d{2}$/.test(r.fecha)).map((r) => [r.fecha, r.area, Number(r.hora), r.picker ?? "", Number(r.lpn), Number(r.lineas), Number(r.und_asig), Number(r.und_emp)]);
    const dias = [...new Set(f.map((x) => String(x[0])))].sort();
    setPrev({ archivo: file.name, f, dias, lin: f.reduce((t, x) => t + Number(x[5]), 0) });
  }
  function cargar() {
    if (!prev) return;
    start(async () => {
      const T = 5000, bl: (string | number)[][][] = [];
      for (let i = 0; i < prev.f.length; i += T) bl.push(prev.f.slice(i, i + T));
      let n = 0, sig = 0, err = "";
      await Promise.all([0, 1, 2].map(async () => { while (!err && sig < bl.length) { const b = bl[sig++]; const r = await cargarHistorial(b); if (!r.ok) { err = r.mensaje; return; } n += b.length; setMsg({ ok: true, t: `Cargando ${fmtNum(n)} de ${fmtNum(prev.f.length)}…` }); } }));
      if (err) return setMsg({ ok: false, t: err });
      setMsg({ ok: true, t: `${fmtNum(n)} filas cargadas (${prev.dias.length} días) ✓` }); setPrev(null);
    });
  }
  return (
    <section className="rounded-xl bg-tarjeta p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="font-semibold">Cargar historial de picking</h2><p className="text-sm text-suave">Resumen por día, área, hora y picker (archivo preparado). Si se vuelve a subir, reemplaza sin duplicar.</p></div>
        <label className="flex h-11 cursor-pointer items-center gap-2 rounded-lg border border-borde px-4 text-sm font-semibold"><History size={16} /> Elegir resumen
          <input type="file" accept={ACEPTA} className="sr-only" onChange={(e) => { if (e.target.files?.[0]) leer(e.target.files[0]); e.target.value = ""; }} /></label>
      </div>
      {prev && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-borde p-3 text-sm">
          <span className="font-medium">{prev.archivo}</span><span>{fmtNum(prev.f.length)} filas · {prev.dias.length} días · {fmtNum(prev.lin)} líneas</span>
          <span className="text-suave">del {prev.dias[0]?.split("-").reverse().join("/")} al {prev.dias.at(-1)?.split("-").reverse().join("/")}</span>
          <div className="ml-auto flex gap-2">
            <button onClick={() => setPrev(null)} className="h-10 rounded-lg border border-borde px-3">Cancelar</button>
            <button disabled={p} onClick={cargar} className="h-10 rounded-lg bg-marca px-4 font-semibold text-white disabled:opacity-60">{p ? "Cargando…" : "Confirmar carga"}</button>
          </div>
        </div>)}
      {msg && <p role="status" className={`mt-3 text-sm ${msg.ok ? "text-green-700 dark:text-green-400" : "text-marca-oscuro"}`}>{msg.t}</p>}
    </section>
  );
}
