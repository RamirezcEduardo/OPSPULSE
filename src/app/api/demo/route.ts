import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase/config";

/** Página pública: datos de contacto (WhatsApp) que no van escritos en el HTML. */
export function GET() {
  return NextResponse.json({ wa: (process.env.WHATSAPP_NUMERO ?? "").replace(/\D/g, "") || null });
}

const txt = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Solicitud de demo desde la página pública. Inserta con la llave pública; RLS solo permite insertar. */
export async function POST(req: Request) {
  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 }); }
  if (txt(b.web, 200)) return NextResponse.json({ ok: true }); // trampa para bots
  const d = { nombre: txt(b.nombre, 120), empresa: txt(b.empresa, 160), correo: txt(b.correo, 160).toLowerCase(), telefono: txt(b.telefono, 40) || null, operacion: txt(b.operacion, 80) || null, mensaje: txt(b.mensaje, 2000) || null };
  if (d.nombre.length < 2 || d.empresa.length < 2) return NextResponse.json({ error: "Completa tu nombre y empresa." }, { status: 400 });
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.correo)) return NextResponse.json({ error: "Revisa tu correo." }, { status: 400 });
  const s = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { error } = await s.from("solicitud_demo").insert(d);
  if (error) return NextResponse.json({ error: "No se pudo registrar." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
