"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function revertirAjuste(id: number) {
  const s = await createClient();
  const { error } = await s.rpc("bulto_revertir_ajuste", { p_id: id });
  if (error) return { ok: false, mensaje: error.message.replace(/^.*?: /, "") };
  ["/busqueda/regularizados", "/busqueda/perdidos", "/busqueda/sin-ubicacion", "/busqueda/resumen"].forEach((p) => revalidatePath(p));
  return { ok: true, mensaje: "Revertido: volvió a pendientes." };
}

export async function revertirRecuperacion(id: number) {
  const s = await createClient();
  const { error } = await s.rpc("bulto_revertir_recuperacion", { p_id: id });
  if (error) return { ok: false, mensaje: error.message.replace(/^.*?: /, "") };
  ["/busqueda/regularizados", "/busqueda/perdidos", "/busqueda/sin-ubicacion", "/busqueda/resumen"].forEach((p) => revalidatePath(p));
  return { ok: true, mensaje: "Recuperación anulada." };
}
