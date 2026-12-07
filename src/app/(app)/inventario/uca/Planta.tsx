import Link from "next/link";

type P = { k: string; a?: string; pos: number; oc: number };
const pct = (p: P) => (p.pos ? (p.oc / p.pos) * 100 : 0);
const fondo = (v: number) => (v >= 85 ? "#dc2626" : v >= 70 ? "#f59e0b" : "#16a34a");

/** Mapa de planta: cada área es un bloque; cada pasillo, un tile vertical entre racks, en orden desde la pared (01). Pintado por UCA con los filtros activos. */
export function Planta({ pasillos, sp }: { pasillos: P[]; sp: Record<string, string | undefined> }) {
  const areas = [...new Set(pasillos.map((x) => x.a ?? ""))].sort();
  const href = (k: string) => {
    const q = Object.fromEntries(Object.entries(sp).filter(([kk, v]) => v && kk !== "bahia" && kk !== "pasillo") as [string, string][]);
    if (sp.pasillo !== k) q.pasillo = k;
    return `?${new URLSearchParams(q)}#rack`;
  };
  return (
    <section className="rounded-xl bg-tarjeta p-5">
      <h2 className="font-semibold text-marca">Mapa de planta · vista desde arriba</h2>
      <p className="mb-3 text-xs text-suave">Cada planta es un área del almacén, una al lado de la otra. Cada columna es un pasillo, en orden desde la pared. El color es la UCA con los filtros de arriba (altura, nivel). Toca un pasillo para verlo de frente.</p>
      <div className="flex gap-3.5 overflow-x-auto pb-1.5">
        {areas.map((ar) => {
          const xs = pasillos.filter((x) => (x.a ?? "") === ar).sort((a, b) => a.k.localeCompare(b.k, "es", { numeric: true }));
          const tp = xs.reduce((t, x) => t + x.pos, 0), to = xs.reduce((t, x) => t + x.oc, 0);
          return (
            <div key={ar} className="shrink-0 rounded-lg border-2 border-borde bg-fondo px-2.5 pt-2.5">
              <div className="mb-2 flex items-baseline justify-between gap-3"><b className="text-[15px]">{ar || "Sin área"}</b>
                <span className="text-right text-xs text-suave">{xs.length} pasillos · UCA <b className="text-texto">{tp ? ((to / tp) * 100).toFixed(2) : "0.00"}%</b>
                  <span className="block"><b className="text-orange-600">{to.toLocaleString("es-PE")}</b> ocupadas · <b className="text-green-700 dark:text-green-400">{(tp - to).toLocaleString("es-PE")}</b> libres</span></span></div>
              <div className="flex items-stretch gap-[3px]">
                <span className="w-[7px] rounded-sm bg-[repeating-linear-gradient(45deg,#c8ccd4_0_3px,transparent_3px_6px)]" title="Pared" />
                {xs.map((x) => { const v = pct(x), on = sp.pasillo === x.k; return (
                  <Link key={x.k} href={href(x.k)} scroll={false} title={`${x.k} · ${x.oc}/${x.pos} · ${v.toFixed(2)}%`}
                    className={`flex w-7 flex-col items-center gap-[2px] rounded-[5px] p-[2px] ${on ? "ring-2 ring-marca" : "hover:ring-2 hover:ring-marca/50"}`}>
                    <span className="h-28 w-full rounded-[3px]" style={{ background: fondo(v), opacity: 0.3 + v / 140 }} />
                    <span className="text-[10px] font-bold leading-none">{x.k.split("-")[1] ?? x.k}</span>
                    <span className="text-[9px] tabular-nums leading-none text-suave">{Math.round(v)}%</span>
                    <span className="text-[8px] font-semibold tabular-nums leading-none text-orange-600">{x.oc}</span>
                    <span className="text-[8px] font-semibold tabular-nums leading-none text-green-700 dark:text-green-400">{x.pos - x.oc}</span>
                  </Link>); })}
              </div>
              <div className="-mx-2.5 mt-1.5 border-t-[3px] border-amber-400 pb-1 pt-0.5 text-center text-[9px] tracking-[.12em] text-suave">CORREDOR · SALIDA</div>
            </div>);
        })}
      </div>
      <div className="mt-3.5 flex flex-wrap items-center gap-4 border-t border-borde pt-3 text-xs text-suave">
        <span><i className="mr-1.5 inline-block h-3.5 w-3.5 rounded-[3px] bg-green-600 align-[-2px]" />Verde · UCA menor a 70% (hay espacio)</span>
        <span><i className="mr-1.5 inline-block h-3.5 w-3.5 rounded-[3px] bg-amber-500 align-[-2px]" />Ámbar · 70% a 85% (atención)</span>
        <span><i className="mr-1.5 inline-block h-3.5 w-3.5 rounded-[3px] bg-red-600 align-[-2px]" />Rojo · 85% o más (casi lleno)</span>
        <span>Más libre<i className="mx-1.5 inline-block h-2.5 w-16 rounded-[3px] bg-gradient-to-r from-green-600/35 to-green-600" />más ocupado</span>
        <span><i className="mr-1.5 inline-block h-3.5 w-3.5 rounded-[3px] bg-[repeating-linear-gradient(45deg,#c8ccd4_0_3px,transparent_3px_6px)] align-[-2px]" />Pared</span>
        <span><i className="mr-1.5 inline-block h-1 w-3.5 bg-amber-400 align-middle" />Corredor de salida</span>
        <span>Bajo cada pasillo: % UCA · <b className="text-orange-600">ocupadas</b> · <b className="text-green-700 dark:text-green-400">libres</b></span>
      </div>
    </section>
  );
}
