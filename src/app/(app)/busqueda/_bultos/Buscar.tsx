"use client";

import { arreglarTexto } from "@/lib/parsers/csv";
import { useEffect, useMemo, useState, useTransition } from "react";
import { Search } from "lucide-react";
import { Fotos } from "@/components/Fotos";
import { CopiarLista } from "@/components/CopiarLista";
import { Contraparte } from "@/components/Contraparte";
import { fmtNum, fmtSoles } from "@/lib/formato";
import { areaDeUbicacion, asignarResponsables, pasarAjuste, registrarRecuperacion } from "./actions";
import { AjusteBtn } from "./AjusteBtn";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type B = Record<string, any>;

/** Semana ISO actual (hora de Lima) en formato 2026-S48: los tickets abiertos de semanas anteriores pasan a esta. */
const SEM_ACTUAL = (() => {
  const d = new Date(new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" }) + "T12:00:00Z");
  const t = new Date(d); t.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  const w = Math.ceil(((+t - +new Date(Date.UTC(t.getUTCFullYear(), 0, 1))) / 864e5 + 1) / 7);
  return `${t.getUTCFullYear()}-S${String(w).padStart(2, "0")}`;
})();

export function BuscarBultos({ clas, bultos, supervisores, usuarios }: { semana?: string; clas: "perdidos" | "sin_ubicacion"; bultos: B[]; supervisores: string[]; usuarios: string[] }) {
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<B | null>(null);
  const [lista, setLista] = useState(bultos);
  const filtrados = useMemo(() => {
    const t = q.trim().toUpperCase();
    return t ? lista.filter((b) => `${b.nro_lpn} ${b.cod_alternat} ${b.descripcion ?? ""} ${b.ubicacion ?? ""} ${b.nro_grupo ?? ""} ${b.ubicacion_envio ?? ""}`.toUpperCase().includes(t)) : lista;
  }, [q, lista]);
  const [und, setUnd] = useState("");
  const [sup, setSup] = useState("");
  const [causo, setCauso] = useState("");
  const [ubic, setUbic] = useState("");
  const [coment, setComent] = useState("");
  const [fotos, setFotos] = useState<string[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [pend, start] = useTransition();
  const abrir = (b: B) => { setSel(b); setUnd(String(b.unidades_pendientes ?? "")); setSup(b.supervisor ?? ""); setCauso(b.usuario_causo ?? ""); setUbic(""); setComent(""); setFotos([]); setMsg(null); };

  function guardarResp() {
    start(async () => {
      const r = await asignarResponsables(clas, sel!.id, sup, causo);
      setMsg(r.mensaje);
      if (r.ok) setLista((l) => l.map((x) => x.id === sel!.id ? { ...x, supervisor: sup || null, usuario_causo: causo || null } : x));
    });
  }

  function guardar() {
    const u = Number(und);
    const valorUnit = sel!.cantidad_actual ? Number(sel!.valor_total ?? 0) / Number(sel!.cantidad_actual) : 0;
    start(async () => {
      const r = await registrarRecuperacion(clas, { bulto_id: sel!.id, unidades: u, valor: Math.round(u * valorUnit * 100) / 100, ubicacion_encontrado: ubic.toUpperCase() || null, fotos, comentario: coment || null });
      setMsg(r.mensaje);
      if (r.ok) {
        const resta = Number(sel!.unidades_pendientes) - u;
        setLista((l) => resta <= 0 ? l.filter((x) => x.id !== sel!.id) : l.map((x) => x.id === sel!.id ? { ...x, unidades_pendientes: resta, estado: "parcial" } : x));
        setSel(null);
      }
    });
  }

  if (sel) return (
    <article className="flex flex-col gap-4 rounded-xl bg-tarjeta p-5">
      <button onClick={() => setSel(null)} className="self-start text-sm text-suave">← Volver a la lista</button>
      <div>
        <p className="font-mono text-xl font-extrabold">{sel.nro_lpn}</p>
        <p className="mt-1 font-semibold">{sel.cod_alternat} · {sel.descripcion}</p>
        <p className="text-sm text-suave">Ubicación {sel.ubicacion ?? "—"} · {sel.dias_demora} días{sel.nro_grupo ? ` · Grupo ${sel.nro_grupo}` : ""}</p>
        {sel.ubicacion_envio && <p className="mt-1 rounded-lg bg-fondo p-2 text-sm">📍 Reportado en <b className="font-mono">{sel.ubicacion_envio}</b><AreaUbic u={sel.ubicacion_envio} />
          {Array.isArray(sel.otras_ubicaciones) && sel.otras_ubicaciones.length > 1 && <span className="text-suave"> · también: {sel.otras_ubicaciones.map((o: { ubicacion: string }) => o.ubicacion).filter((u: string) => u !== sel.ubicacion_envio).join(", ")}</span>}</p>}
        <p className={`mt-1 rounded-lg p-2 text-sm font-semibold ${String(sel.diagnostico).startsWith("MASTER") ? "bg-blue-100 text-blue-900" : String(sel.diagnostico).startsWith("UNIDADES") ? "bg-amber-100 text-amber-900" : "bg-fondo"}`}>
          🔎 {sel.diagnostico}{sel.caja_estandar > 1 ? ` · caja de ${sel.caja_estandar} und` : ""}{sel.masters ? ` · ${sel.masters} master${sel.masters > 1 ? "s" : ""}` : ""}{sel.unidades_sueltas ? ` + ${sel.unidades_sueltas} und` : ""}</p>
        <p className="text-sm">Pendiente <b>{fmtNum(sel.unidades_pendientes)} und</b> · {fmtSoles(Number(sel.valor_pendiente))}</p>
      </div>
      {sel.cod_alternat && <Contraparte key={sel.id} referencia={sel.ubicacion_envio || sel.ubicacion} sku={String(sel.cod_alternat)} pendientes={Number(sel.unidades_pendientes)} desde={`${new Date().getFullYear()}-${String(Math.floor(new Date().getMonth() / 3) * 3 + 1).padStart(2, "0")}-01`} />}
      <section className="flex flex-col gap-3 rounded-xl border border-borde p-3">
        <p className="text-sm font-semibold">Responsables</p>
        <label className="flex flex-col gap-1 text-sm">Supervisor a cargo
          <input list="sup-bultos" value={sup} onChange={(e) => setSup(e.target.value.toUpperCase())} className="h-12 rounded-xl border border-borde bg-tarjeta px-3" />
          <datalist id="sup-bultos">{supervisores.map((x) => <option key={x} value={x} />)}</datalist></label>
        <label className="flex flex-col gap-1 text-sm">Usuario que causó la falencia
          <input list="usr-bultos" value={causo} onChange={(e) => setCauso(e.target.value)} autoCapitalize="none" className="h-12 rounded-xl border border-borde bg-tarjeta px-3" />
          <datalist id="usr-bultos">{usuarios.map((x) => <option key={x} value={x} />)}</datalist></label>
        <button disabled={pend} onClick={guardarResp} className="h-11 rounded-xl border-2 border-marca font-semibold text-marca disabled:opacity-40">Guardar responsables</button>
      </section>
      <label className="flex flex-col gap-1 text-sm font-semibold">Unidades recuperadas
        <input type="number" inputMode="numeric" value={und} onChange={(e) => setUnd(e.target.value)} className="h-12 rounded-xl border border-borde bg-tarjeta px-3 text-lg font-normal" />
        <span className="text-xs font-normal text-suave">Si es menos que lo pendiente, queda como PARCIAL y puedes registrar más después.</span></label>
      <label className="flex flex-col gap-1 text-sm">Ubicación donde se encontró<input value={ubic} onChange={(e) => setUbic(e.target.value)} className="h-12 rounded-xl border border-borde bg-tarjeta px-3 font-mono" /></label>
      <Fotos carpeta={clas} fotos={fotos} setFotos={setFotos} />
      <textarea rows={2} placeholder="Comentario (opcional)" value={coment} onChange={(e) => setComent(e.target.value)} className="rounded-xl border border-borde bg-tarjeta p-3 text-sm" />
      <button disabled={pend || !(Number(und) > 0)} onClick={guardar} className="h-14 rounded-xl bg-marca text-lg font-bold text-white disabled:opacity-40">{pend ? "Guardando…" : "Registrar recuperación"}</button>
      {msg && <p role="status" className="text-center text-sm">{msg}</p>}
    </article>
  );

  return (
    <div className="flex flex-col gap-3">
      {msg && <p role="status" className="rounded-xl bg-green-100 p-3 text-sm font-semibold text-green-800">{msg}</p>}
      <label className="flex h-12 items-center gap-2 rounded-xl border border-borde bg-tarjeta px-3">
        <Search size={18} className="text-suave" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar LPN, SKU, descripción o ubicación" className="h-full flex-1 bg-transparent outline-none" aria-label="Buscar" />
      </label>
      <details className="group rounded-xl">
        <summary className="flex cursor-pointer list-none items-center justify-between rounded-xl bg-tarjeta px-4 py-2.5 text-sm font-semibold">{clas === "perdidos" ? "Lista de LPN para copiar" : "Listas para copiar (LPN y grupos)"}
          <span className="text-xs text-suave"><span className="group-open:hidden">Mostrar ▾</span><span className="hidden group-open:inline">Ocultar ▴</span></span></summary>
        <div className="mt-2 flex flex-col gap-2">
          {clas === "perdidos" ? <CopiarLista titulo="LPN pendientes para copiar (seguimiento en sistema)" valores={filtrados.map((b) => b.nro_lpn)} /> : <CopiarLista titulo="LPN sin grupo para copiar" valores={filtrados.filter((b) => !b.nro_grupo).map((b) => b.nro_lpn)} />}
          {clas !== "perdidos" && <CopiarLista titulo="Nro de grupo sin ubicación reportada para copiar" valores={[...new Set(filtrados.filter((b) => b.nro_grupo && !b.ubicacion_envio).map((b) => String(b.nro_grupo)))]} />}
        </div>
      </details>
      <p className="text-sm text-suave"><b className="text-texto">{filtrados.length} bultos pendientes</b> · {fmtNum(filtrados.reduce((a, b) => a + Number(b.unidades_pendientes), 0))} und · riesgo total <b className="text-marca">{fmtSoles(filtrados.reduce((a, b) => a + Number(b.valor_pendiente), 0))}</b> · más antiguos primero</p>
      <div className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
      {filtrados.slice(0, 200).map((b) => (
        <div key={b.id} className="relative">
        <button onClick={() => abrir(b)} className="flex w-full flex-col gap-1 rounded-xl bg-tarjeta p-4 pb-12 text-left active:scale-[.99]">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-sm font-bold">{b.nro_lpn}</span>
            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${b.dias_demora > 15 ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-900"}`}>{b.dias_demora} días</span>
          </div>
          <span className="truncate text-sm">{b.cod_alternat} · {b.descripcion}</span>
          <span className="text-xs font-semibold">{arreglarTexto(String(b.familia_producto ?? "")).replace(/Ã[‘'’]/g, "Ñ")}</span>
          {(() => { const c = Number(b.caja_estandar) || 0, m = Number(b.masters) || 0, u = Number(b.unidades_sueltas) || 0;
            if (c <= 1) return <span className="rounded-lg bg-fondo px-2 py-1 text-xs text-suave">Sin master pack registrado para este SKU</span>;
            const txt = `${m ? `${m} master${m > 1 ? "s" : ""} de ${c} und` : ""}${m && u ? " + " : ""}${u ? `${u} und suelta${u > 1 ? "s" : ""}` : ""}`;
            const [diag, col] = m && !u ? ["Posible error de REABASTO", "bg-orange-100 text-orange-900"] : !m ? ["Posible error de PICKING", "bg-blue-100 text-blue-900"] : ["Mixto: REABASTO + PICKING", "bg-purple-100 text-purple-900"];
            return <span className={`rounded-lg px-2 py-1 text-xs font-semibold ${col}`}>{txt} → {diag}</span>; })()}
          <div className="flex flex-wrap gap-1.5 text-xs">
            {b.semana_calc && (b.estado === "parcial" && String(b.semana_calc) < SEM_ACTUAL
              ? <span className="rounded-full bg-grafito px-2 py-0.5 font-semibold text-white">{SEM_ACTUAL} <span className="font-normal opacity-70">(origen {String(b.semana_calc).slice(5)})</span></span>
              : <span className="rounded-full bg-grafito px-2 py-0.5 font-semibold text-white">{String(b.semana_calc)}</span>)}
            {b.estado === "parcial" && <span className="rounded-full bg-amber-200 px-2 py-0.5 font-semibold text-amber-900">Arrastre · {fmtNum(b.unidades_recuperadas)} ubicadas, faltan {fmtNum(b.unidades_pendientes)}</span>}
            {(clas !== "perdidos" || b.nro_grupo) && <span className={`rounded-full px-2 py-0.5 font-semibold ${b.nro_grupo ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>{b.nro_grupo ? `Grupo ${b.nro_grupo}` : "Sin grupo"}</span>}
            <span className={`rounded-full px-2 py-0.5 font-semibold ${b.ubicacion_envio ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>{b.ubicacion_envio ? <>📍 <span className="font-mono">{b.ubicacion_envio}</span></> : "Sin ubicación reportada"}</span>
          </div>
          <span className="text-xs text-suave">{b.supervisor ? `Sup. ${b.supervisor}` : "Sin supervisor"} · pend. {fmtNum(b.unidades_pendientes)} und · <b className="text-texto">{fmtSoles(Number(b.valor_pendiente))}</b>{Number(b.unidades_pendientes) > 0 ? ` (${fmtSoles(Number(b.valor_pendiente) / Number(b.unidades_pendientes))} c/u)` : ""} {b.estado === "parcial" ? "· PARCIAL" : ""} {b.alerta ? `· ${b.alerta}` : ""}</span>
        </button>
        <AjusteBtn lpn={b.nro_lpn} onOk={async (c) => { const r = await pasarAjuste(clas, b.id, c); if (r.ok) setLista((l) => l.filter((x) => x.id !== b.id)); return r; }} />
        </div>))}
      </div>
    </div>
  );
}

function AreaUbic({ u }: { u: string }) {
  const [a, setA] = useState<string | null>(null);
  useEffect(() => { let vivo = true; areaDeUbicacion(u).then((x) => { if (vivo) setA(x); }); return () => { vivo = false; }; }, [u]);
  return a ? <span className="ml-2 rounded-full bg-grafito px-2 py-0.5 text-xs font-semibold text-white">{a}</span> : null;
}
