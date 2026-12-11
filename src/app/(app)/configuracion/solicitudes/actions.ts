"use server";

import { revalidatePath } from "next/cache";
import { exigirAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function marcarAtendido(id: number, atendido: boolean) {
  await exigirAdmin();
  const s = await createClient();
  const { error } = await s.from("solicitud_demo").update({ atendido }).eq("id", id);
  revalidatePath("/configuracion/solicitudes");
  return error ? { ok: false, mensaje: error.message } : { ok: true, mensaje: "" };
}
