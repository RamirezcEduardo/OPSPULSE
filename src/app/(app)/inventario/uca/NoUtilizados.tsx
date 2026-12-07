"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { marcarPasillo } from "./actions";

type P = { k: string; a: string };
/** Marcar pasillos como «no utilizados»: salen del cálculo de la UCA (se pueden volver a activar). */
export function NoUtilizados({ activos, excluidos }: { activos: P[]; excluidos: P[] }) {
  const [abierto, setAbierto] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [p, start] = useTransition();
  const router = useRouter();
  const ex = new Set(excluidos.map((x) => x.k));
  const todos = [...activos, ...excluidos].sort((x, y) => x.k.localeCompare(y.k, "es", { numeric: true }));
  const areas = [...new Set(todos.map((x) => x.a ?? ""))].sort();
  const tocar = (k: string) => start(async () => { const r = await marcarPasillo(k, !ex.has(k)); if (!r.ok) setErr(r.mensaje); else { setErr(null); router.refresh(); } });
  return (
    <div className="mt-4 border-t border-borde pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm">{excluidos.length ? <>Pasillos no utilizados (fuera de la UCA): <b>{excluidos.map((x) => x.k).join(", ")}</b></> : <span className="text-suave">Todos los pasillos cuentan para la UCA.</span>}</p>
        <button onClick={() => setAbierto((v) => !v)} className="h-9 rounded-lg border border-borde px-3 text-sm font-semibold">{abierto ? "Listo" : "Marcar pasillos no utilizados"}</button>
      </div>
      {abierto && (
        <div className="mt-3 flex flex-col gap-3">
          <p className="text-xs text-suave">Toca un pasillo para sacarlo del cálculo (queda tachado) o para volver a incluirlo. Sus posiciones dejan de sumar en posiciones, ocupadas y UCA.</p>
          {areas.map((a) => (
            <div key={a} className="flex flex-wrap items-center gap-1.5"><b className="w-10 text-sm">{a}</b>
              {todos.filter((x) => (x.a ?? "") === a).map((x) => { const off = ex.has(x.k); return (
                <button key={x.k} disabled={p} onClick={() => tocar(x.k)} aria-pressed={off} title={off ? "No utilizado · tocar para incluir" : "Tocar para marcar como no utilizado"}
                  className={`h-8 min-w-10 rounded-md border px-2 text-xs font-semibold ${off ? "border-borde bg-fondo text-suave line-through" : "border-green-600 text-green-700 dark:text-green-400"}`}>{x.k.split("-")[1] ?? x.k}</button>); })}
            </div>))}
          {err && <p className="text-sm text-marca">{err}</p>}
        </div>)}
    </div>
  );
}
