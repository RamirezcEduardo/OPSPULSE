/** DATA PICKING FAP (Inka2/Logfire): 1 fila = 1 bandeja (NRO LPN). Solo guarda las columnas que usan los dashboards. */
export type FilaPicking = { nro_lpn: string; fecha: string; area: string; sub_area: string; cluster: string; estado: string; estado2: string; lineas: number; und_asig: number; und_empac: number; usua_pick: string; tipo_caja: string; hora_empac: string | null };
const n = (v?: string) => { const x = Number(String(v ?? "").replace(/,/g, "")); return Number.isFinite(x) ? Math.round(x) : 0; };
const p2 = (v?: string) => String(v ?? "").padStart(2, "0");
/** "28/11/2026 15:04:01" → "2026-11-28T15:04:01" (hora local) */
export function horaIso(v?: string): string | null {
  const m = String(v ?? "").match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  return m ? `${m[3]}-${p2(m[2])}-${p2(m[1])}T${p2(m[4])}:${m[5]}:${m[6] ?? "00"}` : null;
}
/** Áreas del WMS → nombre operativo del CD. */
const AREAS: Record<string, string> = { MZ_CASES: "MEZZANINE", MEZZANINE: "MEZZANINE", "FULL LPN": "ALMACEN", "FULL LPN CASE": "ALMACEN", "KNAPP MAN": "KNAPP MANUAL", SDA: "KNAPP AUTOMATIZADO", OTRO: "RESERVA", REFRIGERADOS: "CAMARA FRIA" };
export const areaPicking = (a?: string) => { const x = String(a ?? "").toUpperCase().trim(); return AREAS[x] ?? x; };
export function mapearPicking(filas: Record<string, string>[]): FilaPicking[] {
  const m = new Map<string, FilaPicking>();
  for (const r of filas) {
    const lpn = (r["NRO LPN"] ?? "").trim();
    // Fecha del documento = FECHA ASIG (día de asignación). AÑO/MES/DIA es el día en que se empacó y puede pasar de medianoche.
    const fa = (r["FECHA ASIG"] ?? "").trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    const a = fa?.[3] ?? r["AÑO"] ?? r["ANO"], me = fa?.[2] ?? r["MES"], d = fa?.[1] ?? r["DIA"];
    if (!lpn || !a || !me || !d) continue;
    m.set(lpn, {
      nro_lpn: lpn, fecha: `${a}-${p2(me)}-${p2(d)}`, area: areaPicking(r["AREA"]), sub_area: (r["SUB_AREA"] ?? "").trim(),
      cluster: (r["CLUSTER"] ?? "").trim(), estado: (r["ESTADO"] ?? "").trim(), estado2: (r["ESTADO2"] ?? "").trim(), lineas: n(r["LINEAS"]), und_asig: n(r["UND ASIG"]), und_empac: n(r["UND EMPAC"]),
      usua_pick: (r["USUA PICK"] ?? "").trim(), tipo_caja: (r["#CAJA"] ?? "").trim(), hora_empac: horaIso(r["HORA2"]),
    });
  }
  // Un archivo = un día: todas las bandejas toman la fecha de documento que más se repite.
  const xs = [...m.values()], c = new Map<string, number>();
  xs.forEach((x) => c.set(x.fecha, (c.get(x.fecha) ?? 0) + 1));
  const dia = [...c].sort((a, b) => b[1] - a[1])[0]?.[0];
  return dia ? xs.map((x) => ({ ...x, fecha: dia })) : xs;
}
