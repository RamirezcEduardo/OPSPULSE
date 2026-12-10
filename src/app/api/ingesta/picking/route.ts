import { NextResponse } from "next/server";
import { gunzipSync } from "node:zlib";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import { parseCSV } from "@/lib/parsers/csv";
import { mapearPicking } from "@/lib/parsers/picking";

export const maxDuration = 60;

/** Recibe el CSV del correo «DATA PICKING FAP» (enviado por Google Apps Script). El token se valida en la base (tabla ingesta_token). */
export async function POST(req: Request) {
  const token = req.headers.get("x-token") ?? "";
  if (!token) return NextResponse.json({ ok: false, error: "Falta token" }, { status: 401 });
  // El CSV del día pasa de 4.5 MB (límite de Vercel): el script lo envía comprimido con gzip (cabecera x-formato: gzip).
  const texto = req.headers.get("x-formato") === "gzip" ? gunzipSync(Buffer.from(await req.arrayBuffer())).toString("utf8") : await req.text();
  const filas = mapearPicking(parseCSV(texto));
  if (!filas.length) return NextResponse.json({ ok: false, error: "Archivo sin filas de picking" }, { status: 400 });
  const s = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const desde = new Date(Date.now() - 60_000).toISOString(); // margen por diferencia de reloj con la base
  let n = 0;
  for (let i = 0; i < filas.length; i += 3000) {
    const { data, error } = await s.rpc("picking_guardar", { p_filas: filas.slice(i, i + 3000), p_token: token });
    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: error.message.includes("Token") ? 401 : 500 });
    n += Number(data ?? 0);
  }
  const { data: q } = await s.rpc("picking_cerrar_dia", { p_fecha: filas[0].fecha, p_desde: desde, p_token: token });
  return NextResponse.json({ ok: true, filas: filas.length, guardadas: n, quitadas: Number(q ?? 0) });
}
