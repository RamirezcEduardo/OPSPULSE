"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Upload } from "lucide-react";
import { ACEPTA, leerArchivo } from "@/lib/parsers/archivo";
import { mapearPicking } from "@/lib/parsers/picking";
import { fmtNum } from "@/lib/formato";
import { pickingCerrar, pickingGuardar, pickingVaciar } from "./actions";

export function CargarPicking({ admin }: { admin: boolean }) {
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [paso, setPaso] = useState<string | null>(null);
  const [confirmar, setConfirmar] = useState(false);
  const router = useRouter();
  async function subir(f: File) {
    setMsg(null); setPaso("Leyendo archivo…");
    try {
      const xs = mapearPicking(await leerArchivo(f));
      if (!xs.length) throw new Error("No encontré filas de picking (columnas AÑO, MES, DIA, NRO LPN…). Si llegó en .zip, descomprímelo primero.");
      const desde = new Date(Date.now() - 60_000).toISOString(); // margen por diferencia de reloj con la base
      for (let i = 0; i < xs.length; i += 2000) {
        setPaso(`Guardando ${fmtNum(Math.min(i + 2000, xs.length))} / ${fmtNum(xs.length)}…`);
        const r = await pickingGuardar(xs.slice(i, i + 2000)); if (!r.ok) throw new Error(r.mensaje);
      }
      await pickingCerrar(f.name, xs.length, xs[0].fecha, desde);
      setMsg({ ok: true, t: `${fmtNum(xs.length)} bandejas actualizadas ✓` }); router.refresh();
    } catch (e) { setMsg({ ok: false, t: (e as Error).message }); } finally { setPaso(null); }
  }
  async function vaciar() {
    setConfirmar(false); setPaso("Vaciando…");
    const r = await pickingVaciar(); setPaso(null);
    setMsg(r.ok ? { ok: true, t: "Data de picking vaciada." } : { ok: false, t: r.mensaje }); router.refresh();
  }
  const btn = "flex h-10 cursor-pointer items-center gap-2 rounded-lg px-4 text-sm font-semibold";
  return (
    <section className="rounded-xl bg-tarjeta p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-suave">Se alimenta solo con cada correo «DATA PICKING FAP». También puedes subir el CSV a mano; cada bandeja (LPN) se actualiza, no se duplica.</p>
        <div className="flex flex-wrap gap-2">
          <label className={`${btn} bg-marca text-white`}><Upload size={16} /> Subir CSV
            <input type="file" accept={ACEPTA} className="sr-only" disabled={!!paso} onChange={(e) => { if (e.target.files?.[0]) subir(e.target.files[0]); e.target.value = ""; }} /></label>
          {admin && (confirmar
            ? <span className="flex items-center gap-2 text-sm">¿Borrar toda la data?<button onClick={vaciar} className={`${btn} bg-red-600 text-white`}>Sí, vaciar</button><button onClick={() => setConfirmar(false)} className={`${btn} border border-borde`}>No</button></span>
            : <button onClick={() => setConfirmar(true)} className={`${btn} border border-borde`}><Trash2 size={16} /> Vaciar data</button>)}
        </div>
      </div>
      {paso && <p className="mt-2 text-sm text-suave">{paso}</p>}
      {msg && <p className={`mt-2 text-sm ${msg.ok ? "text-green-700" : "text-marca"}`}>{msg.t}</p>}
    </section>
  );
}
