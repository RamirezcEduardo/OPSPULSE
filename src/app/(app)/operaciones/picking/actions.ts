"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { FilaPicking } from "@/lib/parsers/picking";

export async function pickingGuardar(filas: FilaPicking[]) {
  const s = await createClient();
  const { data, error } = await s.rpc("picking_guardar", { p_filas: filas });
  return error ? { ok: false, mensaje: error.message, n: 0 } : { ok: true, mensaje: "", n: Number(data ?? 0) };
}
export async function pickingCerrar(archivo: string, n: number, fecha?: string, desde?: string) {
  const s = await createClient();
  if (fecha && desde) await s.rpc("picking_cerrar_dia", { p_fecha: fecha, p_desde: desde });
  const { data: cl } = await s.auth.getClaims();
  await s.from("carga").insert({ fuente: "CONTEO", archivo: `PICKING · ${archivo}`, filas: n, insertadas: n, cargado_por: cl?.claims?.sub });
  revalidatePath("/operaciones/picking");
}
export async function pickingVaciar() {
  const s = await createClient();
  const { error } = await s.rpc("picking_vaciar");
  revalidatePath("/operaciones/picking");
  return error ? { ok: false, mensaje: error.message } : { ok: true, mensaje: "" };
}

export async function cargarHistorial(filas: (string | number)[][]) {
  const s = await createClient();
  const { data, error } = await s.rpc("picking_hist_cargar", { p_filas: filas });
  if (error) return { ok: false, n: 0, mensaje: error.message.replace(/^.*?: /, "") };
  return { ok: true, n: Number(data ?? 0), mensaje: "" };
}
