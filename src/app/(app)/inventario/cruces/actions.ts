"use server";

import { createClient } from "@/lib/supabase/server";

export type Mov = { fecha: string; nro_grupo: string | null; ubicacion: string | null; area: string | null; un: number; valor: number; motivo: string; gestion: string; fuente: string; descripcion: string | null };

export async function consultarContraparte(sku: string, desde: string | null) {
  const s = await createClient();
  const { data, error } = await s.rpc("consulta_contraparte", { p_sku: sku.trim(), p_desde: desde || null });
  if (error) return { ok: false as const, mensaje: error.message, movs: [] as Mov[] };
  return { ok: true as const, mensaje: "", movs: (data ?? []) as Mov[] };
}

export type Cercano = { cod_alternat: string; descripcion: string | null; ubicacion: string; un: number; valor: number; ultimo: string; distancia: number };
/** Otros SKU con saldo positivo en la misma ubicación o el mismo pasillo a ±3 bahías: posible cruce de producto. */
export async function crucesCercanos(ubic: string, sku: string, desde: string | null) {
  const s = await createClient();
  const { data, error } = await s.rpc("cruces_cercanos", { p_ubic: ubic, p_sku: sku.trim(), p_desde: desde || null });
  return error ? ([] as Cercano[]) : ((data ?? []) as Cercano[]);
}

export type CrucePres = { origen: string; fecha_base: string; un_base: number; factor_base: number; ubic_base: string | null; cod_alternat: string; descripcion: string; fecha: string; un: number; factor: number; ubicacion: string | null; equivalencia: string };
/** Cruce entre presentaciones del mismo producto (caja × N und vs unidad suelta) con movimientos de signo contrario equivalentes. */
export async function crucesPresentacion(sku: string, desde: string | null, pend?: number | null) {
  const s = await createClient();
  const { data, error } = await s.rpc("cruces_presentacion", { p_sku: sku.trim(), p_desde: desde || null, p_pend: pend || null });
  return error ? ([] as CrucePres[]) : ((data ?? []) as CrucePres[]);
}
