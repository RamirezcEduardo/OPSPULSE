import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { obtenerPermisos } from "@/lib/permisos";
import { fmtNum } from "@/lib/formato";
import { Barras } from "@/components/Graficos";
import { CargarPicking } from "./Cargar";

export const dynamic = "force-dynamic";
type Ag = { k: string; asig: number; emp: number };
type D = { dias: string[] | null; areas: string[] | null; actualizado: string | null; kpi: { und: number; emp: number; lineas: number; lpn: number };
  clusters: Ag[] | null; subzonas: Ag[] | null; cajas: { k: string; n: number }[] | null;
  pickers: { k: string; lineas: number; lpn: number; horas: number; lph: number }[] | null;
  horas: { n: number; h: number }[] | null; matriz: { p: string; h: number; l: number }[] | null; por_hora: { h: number; l: number }[] | null };

const META = 120;
const av = (x: Ag) => (x.asig ? (x.emp / x.asig) * 100 : 0);
const semaforo = (p: number) => (p >= 70 ? "#16a34a" : p >= 30 ? "#f59e0b" : "#dc2626");
const hh = (h: number) => `${String(h).padStart(2, "0")}:00`;

export default async function Picking({ searchParams }: { searchParams: Promise<{ area?: string; dia?: string | string[]; cluster?: string }> }) {
  const sp = await searchParams;
  const dias = ([] as string[]).concat(sp.dia ?? []).filter(Boolean);
  const s = await createClient();
  const { nivel, rol } = await obtenerPermisos();
  const esAdmin = rol === "admin";
  const { data } = await s.rpc("picking_dash", { p_dias: dias.length ? dias : null, p_area: sp.area || null, p_cluster: sp.cluster || null });
  const d = data as D | null;
  const puede = nivel("/cargas") === "editar";
  const qs = (o: Record<string, string | undefined>) => {
    const u = new URLSearchParams(); const m = { area: sp.area, cluster: sp.cluster, ...o };
    Object.entries(m).forEach(([k, v]) => v && u.set(k, v)); dias.forEach((x) => u.append("dia", x)); return `?${u}`;
  };
  const k = d?.kpi ?? { und: 0, emp: 0, lineas: 0, lpn: 0 };
  const horas = d?.horas ?? [];
  const nHora = new Map(horas.map((x) => [x.h, x.n]));
  const pickers = [...new Set((d?.matriz ?? []).map((x) => x.p))].map((p) => {
    const cel = new Map((d?.matriz ?? []).filter((x) => x.p === p).map((x) => [x.h, Number(x.l)]));
    return { p, cel, total: [...cel.values()].reduce((a, b) => a + b, 0) };
  }).sort((a, b) => b.total - a.total);
  const ph = (d?.por_hora ?? []).map((x) => ({ h: x.h, l: Number(x.l) }));
  const totalDia = ph.reduce((a, x) => a + x.l, 0), prom = ph.length ? totalDia / ph.length : 0, maxH = Math.max(1, ...ph.map((x) => x.l));
  const varia = ph.length > 1 && ph[ph.length - 2].l ? ((ph[ph.length - 1].l - ph[ph.length - 2].l) / ph[ph.length - 2].l) * 100 : null;
  let acum = 0;
  const celda = (l?: number) => (l == null ? "bg-fondo text-suave" : l >= META ? "bg-green-600 text-white" : l >= META * 0.66 ? "bg-amber-400 text-black" : "bg-red-600 text-white");
  const tab = (a: string | undefined, l: string) => (
    <Link key={l} href={qs({ area: a, cluster: undefined })} scroll={false} className={`rounded-lg px-3 py-2 text-sm font-semibold ${(sp.area ?? "") === (a ?? "") ? "bg-marca text-white" : "text-suave hover:text-texto"}`}>{l}</Link>);
  return (
    <div className="flex flex-col gap-5">
      <header><p className="text-sm text-suave">Seguimiento de operaciones</p><h1 className="text-2xl font-extrabold">Picking · productividad</h1>
        <p className="text-sm text-suave">{d?.actualizado ? `Última actualización ${new Date(d.actualizado).toLocaleString("es-PE", { timeZone: "America/Lima", dateStyle: "short", timeStyle: "short" })}` : "Sin data todavía"}</p></header>
      {puede && <CargarPicking admin={esAdmin} />}
      {!d?.dias?.length ? <p className="rounded-xl bg-tarjeta p-6 text-sm text-suave">Aún no llega data de picking.</p> : (<>
        <nav className="flex flex-wrap gap-1 rounded-xl bg-tarjeta p-1">{tab(undefined, "Resumen")}{(d.areas ?? []).map((a) => tab(a, a))}</nav>
        <form className="flex flex-wrap items-center gap-2 rounded-xl bg-tarjeta p-3 text-sm">
          {sp.area && <input type="hidden" name="area" value={sp.area} />}{sp.cluster && <input type="hidden" name="cluster" value={sp.cluster} />}
          <span className="text-suave">Días:</span>
          {(d.dias ?? []).map((x) => <label key={x} className="flex items-center gap-1 rounded-md border border-borde px-2 py-1"><input type="checkbox" name="dia" value={x} defaultChecked={dias.includes(x)} />{x.slice(8)}/{x.slice(5, 7)}</label>)}
          <button className="h-8 rounded-lg bg-marca px-3 font-semibold text-white">Ver</button>
          <span className="text-xs text-suave">{dias.length ? `${dias.length} día(s)` : "Sin marcar = todos los días"}</span>
        </form>
        <section className="grid grid-cols-2 overflow-hidden rounded-xl bg-tarjeta sm:grid-cols-5">
          {[["Und. asignadas", fmtNum(k.und)], ["Und. empacadas", fmtNum(k.emp)], ["Líneas totales", fmtNum(k.lineas)], ["Bandejas (LPN)", fmtNum(k.lpn)], ["Líneas / bandeja", k.lpn ? (k.lineas / k.lpn).toFixed(2) : "—"]].map(([t, v]) => (
            <div key={t} className="text-center"><p className="bg-grafito py-1 text-xs font-semibold text-white">{t}</p><p className="py-3 text-xl font-bold tabular-nums">{v}</p></div>))}
        </section>
        <section className="rounded-xl bg-tarjeta p-5">
          <h2 className="font-semibold">Avance por cluster <span className="text-xs font-normal text-suave">· und. empacadas ÷ asignadas · toca uno para filtrar{sp.cluster ? ` (activo: ${sp.cluster}, tócalo de nuevo para quitarlo)` : ""}</span></h2>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{(d.clusters ?? []).map((c) => { const p = av(c), on = sp.cluster === c.k; return (
            <Link key={c.k} href={qs({ cluster: on ? undefined : c.k })} scroll={false} className={`flex flex-col items-center gap-1 rounded-xl border p-3 ${on ? "border-marca ring-2 ring-marca" : "border-borde"}`}>
              <span className="grid h-24 w-24 place-items-center rounded-full" style={{ background: `conic-gradient(${semaforo(p)} ${p * 3.6}deg, var(--color-fondo, #eee) 0)` }}>
                <span className="grid h-[72px] w-[72px] place-items-center rounded-full bg-tarjeta text-lg font-bold tabular-nums">{p.toFixed(0)}%</span></span>
              <b className="text-sm">{c.k}</b><span className="text-xs tabular-nums text-suave">{fmtNum(Number(c.emp))} / {fmtNum(Number(c.asig))}</span></Link>); })}</div>
          <p className="mt-2 flex gap-3 text-xs text-suave"><span>Verde ≥ 70%</span><span>Ámbar 30–69%</span><span>Rojo &lt; 30%</span></p>
        </section>
        <div className="grid gap-4 lg:grid-cols-2">
          <Barras titulo={`Avance por sub-zona (%)${sp.cluster ? ` · ${sp.cluster}` : ""}`} max={100} color={semaforo} fmt={(n) => `${n.toFixed(1)}%`} datos={(d.subzonas ?? []).map((x) => [x.k, av(x)] as [string, number])} />
          <Barras titulo="Tipo de caja (bandejas distintas)" datos={(d.cajas ?? []).map((x) => [x.k, Number(x.n)] as [string, number])} />
        </div>
        <section className="rounded-xl bg-tarjeta p-5">
          <h2 className="font-semibold">Avance de líneas por hora <span className="text-xs font-normal text-suave">· solo Completed, sin wms_api</span></h2>
          <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm"><span>Total: <b>{fmtNum(totalDia)}</b> líneas</span><span>Promedio por corte: <b>{fmtNum(Math.round(prom))}</b></span>
            {varia != null && <span>Último vs penúltimo: <b className={varia >= 0 ? "text-green-700" : "text-red-600"}>{varia >= 0 ? "▲" : "▼"} {Math.abs(varia).toFixed(1)}%</b></span>}</div>
          <div className="mt-3 overflow-x-auto"><table className="w-full min-w-[560px] text-sm">
            <thead className="bg-grafito text-white"><tr>{["Corte", "Hora", "Líneas", "Acumulado", "% del total", "Ritmo vs promedio"].map((h, i) => <th key={h} className={`px-2 py-1.5 font-semibold ${i < 2 ? "text-left" : "text-right"}`}>{h}</th>)}</tr></thead>
            <tbody>{ph.map((x) => { acum += x.l; const r = prom ? x.l / prom : 0; return (
              <tr key={x.h} className="border-b border-borde tabular-nums"><td className="px-2 py-1">Hora {nHora.get(x.h)}</td><td className="px-2 py-1 text-suave">{hh(x.h)}</td>
                <td className="px-2 py-1 text-right font-semibold">{fmtNum(x.l)}</td><td className="px-2 py-1 text-right">{fmtNum(acum)}</td><td className="px-2 py-1 text-right">{totalDia ? ((acum / totalDia) * 100).toFixed(1) : 0}%</td>
                <td className="px-2 py-1"><span className="ml-auto block h-2.5 w-40 rounded bg-fondo"><i className={`block h-2.5 rounded ${r >= 1.05 ? "bg-green-600" : r >= 0.85 ? "bg-amber-500" : "bg-red-600"}`} style={{ width: `${(x.l / maxH) * 100}%` }} /></span></td></tr>); })}</tbody>
          </table></div>
          <p className="mt-2 text-xs text-suave">Ritmo: verde ≥ 105% del promedio · ámbar 85–105% · rojo &lt; 85%. El ancho es relativo a la hora con más líneas.</p>
        </section>
        <section className="rounded-xl bg-tarjeta p-5">
          <h2 className="font-semibold">Productividad por hora · picker × corte <span className="text-xs font-normal text-suave">· meta {META} líneas por corte</span></h2>
          <div className="mt-3 max-h-[560px] overflow-auto"><table className="text-sm">
            <thead className="sticky top-0 bg-grafito text-white"><tr><th className="px-2 py-1.5 text-left">Picker</th>{horas.map((x) => <th key={x.h} className="px-2 py-1.5 text-center font-semibold">Hora {x.n}<br /><span className="text-[10px] font-normal opacity-80">{hh(x.h)}</span></th>)}<th className="px-2 py-1.5 text-right">Total</th></tr></thead>
            <tbody>{pickers.map((p) => (
              <tr key={p.p} className="border-b border-borde tabular-nums"><td className="px-2 py-1 font-mono text-xs">{p.p}</td>
                {horas.map((x) => { const l = p.cel.get(x.h); return <td key={x.h} className="p-0.5"><span className={`block rounded px-2 py-0.5 text-center text-xs font-semibold ${celda(l)}`}>{l ?? "·"}</span></td>; })}
                <td className="px-2 py-1 text-right font-bold">{fmtNum(p.total)}</td></tr>))}</tbody>
          </table></div>
          <p className="mt-2 text-xs text-suave">Verde ≥ {META} · ámbar ≥ {Math.round(META * 0.66)} · rojo menos · gris = no pickeó en ese corte.</p>
        </section>
        <section className="rounded-xl bg-tarjeta p-5">
          <h2 className="font-semibold">Productividad de pickers <span className="text-xs font-normal text-suave">· líneas por hora entre su primer y último empaque</span></h2>
          <div className="mt-3 max-h-[480px] overflow-auto"><table className="w-full min-w-[480px] text-sm">
            <thead className="sticky top-0 bg-grafito text-white"><tr>{["#", "Picker", "Líneas", "Bandejas", "Horas", "Líneas / hora"].map((h, i) => <th key={h} className={`px-2 py-1.5 ${i < 2 ? "text-left" : "text-right"}`}>{h}</th>)}</tr></thead>
            <tbody>{(d.pickers ?? []).map((x, i) => (
              <tr key={x.k} className="border-b border-borde tabular-nums"><td className="px-2 py-1 text-suave">{i + 1}</td><td className="px-2 py-1 font-mono text-xs">{x.k}</td><td className="px-2 py-1 text-right">{fmtNum(Number(x.lineas))}</td>
                <td className="px-2 py-1 text-right">{fmtNum(Number(x.lpn))}</td><td className="px-2 py-1 text-right">{Number(x.horas).toFixed(1)}</td><td className="px-2 py-1 text-right font-bold">{Number(x.lph).toFixed(0)}</td></tr>))}</tbody>
          </table></div>
          <p className="mt-2 text-xs text-suave">Con pocas horas cargadas el número sale alto; se vuelve real conforme llegan más cortes del día.</p>
        </section>
      </>)}
    </div>
  );
}
