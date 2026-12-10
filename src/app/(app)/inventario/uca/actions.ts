"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function ucaPosiciones(filas: Record<string, unknown>[]) {
  const s = await createClient();
  const { error } = await s.from("uca_posicion").upsert(filas, { onConflict: "ubicacion" });
  return error ? { ok: false, mensaje: error.message } : { ok: true, mensaje: "" };
}
export async function ucaLimpiarStock() {
  const s = await createClient();
  const { error } = await s.from("uca_stock").delete().neq("ubicacion", "");
  return error ? { ok: false, mensaje: error.message } : { ok: true, mensaje: "" };
}
export async function ucaStock(filas: Record<string, unknown>[]) {
  const s = await createClient();
  const { error } = await s.from("uca_stock").upsert(filas, { onConflict: "ubicacion" });
  return error ? { ok: false, mensaje: error.message } : { ok: true, mensaje: "" };
}
export async function ucaCerrar(corte: string | null, archivo: string, n: number) {
  const s = await createClient();
  const { data: cl } = await s.auth.getClaims();
  if (corte) await s.rpc("uca_cerrar_corte", { p_corte: corte.slice(0, 10) });
  await s.from("carga").insert({ fuente: "CONTEO", archivo: `UCA · ${archivo}`, filas: n, insertadas: n, cargado_por: cl?.claims?.sub });
  revalidatePath("/inventario/uca");
}

export type Celda = { ubicacion: string; bahia: number; nivel: number; altura: string | null; unidades: number; lpns: number; skus: number; sku: string | null; descripcion: string | null };
export async function ucaRack(pasillo: string) {
  const s = await createClient();
  // La API devuelve como máximo 1000 filas por consulta: se pagina para traer el pasillo completo
  const todo: Celda[] = [];
  for (let d = 0; ; d += 1000) {
    const { data } = await s.rpc("uca_rack", { p_pasillo: pasillo }).range(d, d + 999);
    todo.push(...((data ?? []) as Celda[])); if (!data || data.length < 1000) break;
  }
  return todo;
}

export async function marcarPasillo(pasillo: string, excluir: boolean) {
  const s = await createClient();
  const { error } = await s.rpc("uca_marcar_pasillo", { p_pasillo: pasillo, p_excluir: excluir });
  if (error) return { ok: false, mensaje: error.message.replace(/^.*?: /, "") };
  return { ok: true, mensaje: "" }; // sin revalidar: la página se refresca una sola vez al tocar «Listo»
}

export type FilaDetalle = { ubicacion: string; area: string; pasillo: string; bahia: number; nivel: number; altura: string | null; estado: string; cod_alternat: string | null; descripcion: string | null; unidades: number; lpns: number; skus: number; cuenta_uca: string };
/** Detalle por posición (paginado: la API devuelve máx. 1000 filas por consulta). */
export async function ucaDetalle(desde: number) {
  const s = await createClient();
  const { data } = await s.rpc("uca_detalle").range(desde, desde + 999);
  return (data ?? []) as FilaDetalle[];
}
