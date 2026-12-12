"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { FilaVas } from "@/lib/parsers/vas";

export async function cargarVas(archivo: string, filas: FilaVas[]) {
  const s = await createClient();
  let n = 0;
  for (let i = 0; i < filas.length; i += 2000) {
    const { data, error } = await s.rpc("vas_cargar", { p_archivo: archivo, p_filas: filas.slice(i, i + 2000) });
    if (error) return { ok: false, mensaje: error.message.replace(/^.*?: /, "") };
    n += Number(data ?? 0);
  }
  revalidatePath("/inventario/vas", "layout");
  return { ok: true, mensaje: `${n} incidencias cargadas ✓` };
}

export async function cargarVasLinea(filas: import("@/lib/parsers/vasLinea").FilaVasLinea[]) {
  const s = await createClient();
  let n = 0;
  for (let i = 0; i < filas.length; i += 2000) {
    const { data, error } = await s.rpc("vas_linea_cargar", { p_filas: filas.slice(i, i + 2000) });
    if (error) return { ok: false, mensaje: error.message.replace(/^.*?: /, "") };
    n += Number(data ?? 0);
  }
  revalidatePath("/inventario/vas", "layout");
  return { ok: true, mensaje: `${n.toLocaleString("es-PE")} líneas cargadas ✓` };
}
