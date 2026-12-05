"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function guardarCostos(filas: { cod_alternat: string; costo: number }[]) {
  const s = await createClient();
  let act = 0, nf = 0;
  for (let i = 0; i < filas.length; i += 2000) {
    const { data, error } = await s.rpc("guardar_costos", { p_filas: filas.slice(i, i + 2000) });
    if (error) return { ok: false, mensaje: error.message.replace(/^.*?: /, "") };
    act += Number((data as { actualizados: number }).actualizados); nf += Number((data as { no_encontrados: number }).no_encontrados);
  }
  revalidatePath("/configuracion/costos");
  return { ok: true, mensaje: `${act} costos guardados${nf ? ` · ${nf} códigos no existen en el maestro` : ""} ✓` };
}
export async function buscarProducto(q: string) {
  const s = await createClient();
  const t = q.trim();
  if (t.length < 3) return [];
  const { data } = await s.from("producto").select("cod_alternat,descripcion,costo_unitario,costo_actualizado")
    .or(`cod_alternat.eq.${t.replace(/[,()]/g, "")},descripcion.ilike.%${t.replace(/[,()%]/g, "")}%`).limit(30);
  return (data ?? []) as { cod_alternat: string; descripcion: string; costo_unitario: number | null; costo_actualizado: string | null }[];
}
