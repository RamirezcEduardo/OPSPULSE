import { createClient } from "@/lib/supabase/server";
import { obtenerPermisos } from "@/lib/permisos";
import { Capacidad } from "../Capacidad";
import type { FilaCap } from "../actions";

export const dynamic = "force-dynamic";

export default async function UcaPasillos() {
  const s = await createClient();
  const { nivel } = await obtenerPermisos();
  const { data } = await s.rpc("uca_por_pasillo");
  return (
    <div className="flex flex-col gap-5">
      <header><p className="text-sm text-suave">Control de inventario</p><h1 className="text-2xl font-extrabold">UCA por pasillo</h1></header>
      <Capacidad filas={(data ?? []) as FilaCap[]} puede={nivel("/inventario/uca") === "editar"} />
    </div>
  );
}
