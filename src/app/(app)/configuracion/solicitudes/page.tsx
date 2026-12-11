import { exigirAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Atender } from "./Atender";

export const dynamic = "force-dynamic";
type S = { id: number; creado: string; nombre: string; empresa: string; correo: string; telefono: string | null; operacion: string | null; mensaje: string | null; atendido: boolean };

export default async function Solicitudes() {
  await exigirAdmin();
  const s = await createClient();
  const { data } = await s.from("solicitud_demo").select("id,creado,nombre,empresa,correo,telefono,operacion,mensaje,atendido").order("atendido").order("creado", { ascending: false }).limit(500);
  const xs = (data ?? []) as S[];
  const pend = xs.filter((x) => !x.atendido).length;
  return (
    <div className="flex flex-col gap-5">
      <header><p className="text-sm text-suave">Configuración</p><h1 className="text-2xl font-extrabold">Solicitudes de demo</h1>
        <p className="text-sm text-suave">Llegan desde el formulario de la página pública. {pend} pendiente{pend === 1 ? "" : "s"} de atender.</p></header>
      {!xs.length ? <p className="rounded-xl bg-tarjeta p-6 text-sm text-suave">Aún no hay solicitudes.</p> : (
        <div className="grid gap-3">
          {xs.map((x) => (
            <article key={x.id} className={`rounded-xl bg-tarjeta p-4 ${x.atendido ? "opacity-60" : "border-l-4 border-marca"}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><h2 className="font-semibold">{x.empresa} <span className="font-normal text-suave">· {x.nombre}</span></h2>
                  <p className="text-sm"><a href={`mailto:${x.correo}`} className="text-marca">{x.correo}</a>{x.telefono && <> · <a href={`tel:${x.telefono}`}>{x.telefono}</a></>}{x.operacion && <span className="text-suave"> · {x.operacion}</span>}</p></div>
                <div className="flex items-center gap-3 text-xs text-suave">{new Date(x.creado).toLocaleString("es-PE", { timeZone: "America/Lima", dateStyle: "short", timeStyle: "short" })}<Atender id={x.id} atendido={x.atendido} /></div>
              </div>
              {x.mensaje && <p className="mt-2 whitespace-pre-line text-sm">{x.mensaje}</p>}
            </article>))}
        </div>)}
    </div>
  );
}
