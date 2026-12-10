"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/** Dígito verificador del RUC (módulo 11). */
function rucValido(r: string) {
  if (!/^(10|15|17|20)\d{9}$/.test(r)) return false;
  const f = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
  const s = f.reduce((t, x, i) => t + x * Number(r[i]), 0);
  const d = 11 - (s % 11);
  return (d === 10 ? 0 : d === 11 ? 1 : d) === Number(r[10]);
}

export type DatosRuc = { ruc: string; razon_social: string; estado: string | null; condicion: string | null; direccion: string | null };
/** Consulta el RUC en un servicio de padrón SUNAT. Requiere SUNAT_API_TOKEN en Vercel (p. ej. apis.net.pe); si no hay, se ingresa la razón social a mano. */
export async function consultarRuc(ruc: string): Promise<{ ok: boolean; mensaje: string; datos?: DatosRuc }> {
  const r = ruc.replace(/\D/g, "");
  if (!rucValido(r)) return { ok: false, mensaje: "El RUC no es válido (11 dígitos y dígito verificador)." };
  const token = process.env.SUNAT_API_TOKEN;
  if (!token) return { ok: false, mensaje: "La consulta automática a SUNAT aún no está configurada: escribe la razón social y guarda." };
  try {
    // Tokens «sk_…» son de Decolecta (sucesor de apis.net.pe); los demás, de apis.net.pe v2
    const url = token.startsWith("sk_") ? `https://api.decolecta.com/v1/sunat/ruc?numero=${r}` : `https://api.apis.net.pe/v2/sunat/ruc?numero=${r}`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" }, cache: "no-store" });
    if (!res.ok) return { ok: false, mensaje: res.status === 404 ? "SUNAT no encontró ese RUC." : `No se pudo consultar SUNAT (${res.status}). Escribe la razón social a mano.` };
    const j = (await res.json()) as Record<string, string | null>;
    return { ok: true, mensaje: "", datos: { ruc: r, razon_social: j.razon_social ?? j.razonSocial ?? j.nombre ?? "", estado: j.estado ?? null, condicion: j.condicion ?? null, direccion: j.direccion ?? null } };
  } catch { return { ok: false, mensaje: "No se pudo consultar SUNAT. Escribe la razón social a mano." }; }
}

export async function guardarCliente(c: { ruc: string; razon_social: string; nombre_corto: string; estado: string | null; condicion: string | null; direccion: string | null }) {
  const ruc = c.ruc.replace(/\D/g, "");
  if (!rucValido(ruc)) return { ok: false, mensaje: "El RUC no es válido." };
  if (!c.razon_social.trim()) return { ok: false, mensaje: "Falta la razón social." };
  const s = await createClient();
  const { error } = await s.from("cliente").upsert({ ruc, razon_social: c.razon_social.trim(), nombre_corto: c.nombre_corto.trim() || null, estado_sunat: c.estado, condicion_sunat: c.condicion, direccion: c.direccion });
  if (error) return { ok: false, mensaje: error.message };
  revalidatePath("/configuracion/clientes"); revalidatePath("/configuracion/usuarios");
  return { ok: true, mensaje: "Cliente guardado ✓" };
}
export async function activarCliente(ruc: string, activo: boolean) {
  const s = await createClient();
  const { error } = await s.from("cliente").update({ activo }).eq("ruc", ruc);
  revalidatePath("/configuracion/clientes");
  return error ? { ok: false, mensaje: error.message } : { ok: true, mensaje: "" };
}
