"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { marcarPasillo } from "./actions";

type P = { k: string; a: string };
/** Marcar pasillos como «no utilizados»: salen del cálculo de la UCA (se pueden volver a activar). */
export function NoUtilizados({ activos, excluidos }: { activos: P[]; excluidos: P[] }) {
  const [abierto, setAbierto] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const router = useRouter();
  // Estado local: el cambio se ve al instante y se guarda en segundo plano; el tablero se recalcula una vez al tocar «Listo»
  const [ex, setEx] = useState(() => new Set(excluidos.map((x) => x.k)));
  const [cambios, setCambios] = useState(0);
  const todos = [...activos, ...excluidos].sort((x, y) => x.k.localeCompare(y.k, "es", { numeric: true }));
  const areas = [...new Set(todos.map((x) => x.a ?? ""))].sort();
  const tocar = (k: string) => {
    const excluir = !ex.has(k);
    setEx((s) => { const n = new Set(s); if (excluir) n.add(k); else n.delete(k); return n; }); setCambios((c) => c + 1);
    marcarPasillo(k, excluir).then((r) => { if (!r.ok) { setErr(r.mensaje); setEx((s) => { const n = new Set(s); if (excluir) n.delete(k); else n.add(k); return n; }); } });
  };
  const cerrar = () => { setAbierto(false); if (cambios) { setCambios(0); router.refresh(); } };
  return (
    <div className="mt-4 border-t border-borde pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm">{ex.size ? <>Pasillos no utilizados (fuera de la UCA): <b>{[...ex].sort().join(", ")}</b></> : <span className="text-suave">Todos los pasillos cuentan para la UCA.</span>}</p>
        <button onClick={() => (abierto ? cerrar() : setAbierto(true))} className={`h-9 rounded-lg px-3 text-sm font-semibold ${abierto && cambios ? "bg-marca text-white" : "border border-borde"}`}>{abierto ? (cambios ? "Listo · recalcular UCA" : "Listo") : "Marcar pasillos no utilizados"}</button>
      </div>
      {abierto && (
        <div className="mt-3 flex flex-col gap-3">
          <p className="text-xs text-suave">Toca un pasillo para sacarlo del cálculo (queda tachado) o para volver a incluirlo. Sus posiciones dejan de sumar en posiciones, ocupadas y UCA.</p>
          {areas.map((a) => (
            <div key={a} className="flex flex-wrap items-center gap-1.5"><b className="w-10 text-sm">{a}</b>
              {todos.filter((x) => (x.a ?? "") === a).map((x) => { const off = ex.has(x.k); return (
                <button key={x.k} onClick={() => tocar(x.k)} aria-pressed={off} title={off ? "No utilizado · tocar para incluir" : "Tocar para marcar como no utilizado"}
                  className={`h-8 min-w-10 rounded-md border px-2 text-xs font-semibold ${off ? "border-borde bg-fondo text-suave line-through" : "border-green-600 text-green-700 dark:text-green-400"}`}>{x.k.split("-")[1] ?? x.k}</button>); })}
            </div>))}
          {err && <p className="text-sm text-marca">{err}</p>}
        </div>)}
    </div>
  );
}
