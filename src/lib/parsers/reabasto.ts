import { normArea } from "@/lib/areas";
import { fechaFlexible, fechaLima, num } from "./csv";

export const COLUMNAS_REABASTO = ["Nro Tarea", "Cod Alternat", "Ubic destino", "Estado de tarea", "Tipo Asignac", "Cantidad asignada", "Fe y Hr Crea"];
export const faltanColumnasReabasto = (h: string[]) => COLUMNAS_REABASTO.filter((c) => !h.includes(c));

/** Turno por hora de Lima: Mañana 7–15, Tarde 15–23, Noche resto. */
export function turnoDe(iso: string | null) {
  if (!iso) return null;
  const h = Number(iso.slice(11, 13));
  return h >= 7 && h < 15 ? "Mañana" : h >= 15 && h < 23 ? "Tarde" : "Noche";
}

export function mapearReabasto(r: Record<string, string>) {
  const lpn = r["Nro LPN Entrada"] || r["Nro LPN"] || "";
  const destino = r["Ubic destino"] || "";
  const fecha = fechaLima(r["Fe y Hr Crea"]);
  return {
    clave: [r["Nro Tarea"], lpn, r["Cod Alternat"], destino].join("|"),
    fecha,
    turno: turnoDe(fecha),
    nro_tarea: r["Nro Tarea"] || null,
    nro_orden: r["Nro Orden"] || null,
    tipo_asignac: r["Tipo Asignac"] || null,
    estado: r["Estado de tarea"] || null,
    estado_asignacion: r["Estado"] || null,
    cod_alternat: r["Cod Alternat"] || null,
    descripcion: r["Descripcion"] || null,
    cantidad: num(r["Cantidad asignada"]),
    nro_lpn: lpn || null,
    lote: r["Nro de lote"] || null,
    fecha_prioritaria: r["Fecha prioritaria"] || null,
    ubic_destino: destino || null,
    area: destino ? destino.split("-")[0] : null,
    ubic_origen: r["De ubicación"] || r["Ubicación de paleta"] || null,
    ubic_activo: r["Ubicación activo"] || null,
    nro_carton: r["Num Carton"] || null,
    tipo_lpn: r["Tipo de LPN"] || null,
    usuario: r["Usuario Modificac"] || r["Usua Pick"] || null,
    usuario_pick: r["Usua Pick"] || null,
    usuario_creado: r["Usuario creado"] || null,
    fecha_modif: fechaLima(r["Fe y Hr Modif"]),
  };
}
export type FilaReabasto = ReturnType<typeof mapearReabasto>;

export interface ParamMuestra { aleatorias: number; consol_max: number; max_por_usuario: number; incluir_canceladas: boolean }

/** Muestra diaria: canceladas + hasta N REAB-CONSOL-CAJA + aleatorias estratificadas por área (máx. por usuario). */
export function seleccionarMuestra(tareas: FilaReabasto[], p: ParamMuestra, azar: () => number = Math.random) {
  const cerradas = tareas.filter((t) => /^final|^cancel/i.test(t.estado ?? ""));
  const elegidas = new Map<string, string>();
  if (p.incluir_canceladas) cerradas.filter((t) => /^cancel/i.test(t.estado ?? "")).forEach((t) => elegidas.set(t.clave, "CANCELADA"));
  const mezclar = <T,>(xs: T[]) => xs.map((x) => [azar(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
  mezclar(cerradas.filter((t) => t.tipo_asignac === "REAB-CONSOL-CAJA" && !elegidas.has(t.clave)))
    .slice(0, p.consol_max).forEach((t) => elegidas.set(t.clave, "CONSOLIDACIÓN"));
  const resto = cerradas.filter((t) => /^final/i.test(t.estado ?? "") && !elegidas.has(t.clave));
  const porArea = new Map<string, FilaReabasto[]>();
  resto.forEach((t) => porArea.set(t.area ?? "?", [...(porArea.get(t.area ?? "?") ?? []), t]));
  const cupo = new Map<string, number>();
  const porUsuario = new Map<string, number>();
  const areas = [...porArea.keys()];
  areas.forEach((a) => cupo.set(a, Math.max(1, Math.round((p.aleatorias * porArea.get(a)!.length) / Math.max(1, resto.length)))));
  let total = 0;
  for (const a of areas) {
    for (const t of mezclar(porArea.get(a)!)) {
      if (total >= p.aleatorias || (cupo.get(a) ?? 0) <= 0) break;
      const u = t.usuario ?? "?";
      if ((porUsuario.get(u) ?? 0) >= p.max_por_usuario) continue;
      elegidas.set(t.clave, "ALEATORIA");
      porUsuario.set(u, (porUsuario.get(u) ?? 0) + 1);
      cupo.set(a, (cupo.get(a) ?? 0) - 1);
      total++;
    }
  }
  return elegidas;
}

// ---- Formato "INVENTARIO EN ACTIVOS" (auditoría de reabasto en ubicación activa) ----
export const COLS_ACTIVO = ["ALTERNO", "ACTIVO"];
export function mapearActivo(r: Record<string, string>) {
  const f = fechaFlexible(r["FECH. AUDITADA"] || r["FECHA AUDITADA"] || r["FECHA"]);
  const n = (v: string | undefined) => (v == null || v === "" ? null : Number(String(v).replace(/,/g, "")));
  return {
    fecha: f ? f.slice(0, 10) : new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" }),
    auditor_asignado: null as string | null, // lo asigna quien carga, desde la app
    area: /^MZ(\d)-/i.test((r["ACTIVO"] || r["UBICACION"] || "").trim()) ? `MEZZANINE ${(r["ACTIVO"] || r["UBICACION"] || "").trim().match(/^MZ(\d)/i)![1]}` : normArea(r["AREA"] || r["ÁREA"]),
    usuario_reabasto: r["REABASTECIDO"] || null,
    turno: r["TURNO DE REBASTO"] || r["TURNO DE REABASTO"] || r["TURNO"] || null,
    producto: r["PRODUCTO"] || null,
    descripcion: r["DESCRIPCION"] || r["DESCRIPCIÓN"] || null,
    cod_alternat: (r["ALTERNO"] || r["Cod Alternat"] || "").trim(),
    ubicacion: (r["ACTIVO"] || r["UBICACION"] || "").trim(),
    cant_sistema: n(r["CANT. WMS"]),
    cant_fisica: n(r["CANT. FISICO"] || r["CANT. FÍSICO"]),
    observacion: r["OBSERVACION"] || r["OBSERVACIÓN"] || null,
    cant_reabastecida: null as number | null,
    hora_reabasto: null as string | null,
  };
}
export type FilaActivo = ReturnType<typeof mapearActivo>;

/** Turno del reabasto por hora de Lima: Amanecida antes de 07:00, Mañana 07:00–15:59, Tarde desde 16:00. */
export const turnoReabasto = (iso: string | null) => { if (!iso) return null; const h = Number(iso.slice(11, 13)); return h < 7 ? "Amanecida" : h < 16 ? "Mañana" : "Tarde"; };

/** Export de Asignación del WMS (reabastos del día): una fila por ubicación activa + SKU, con lo reabastecido sumado y la cantidad actual del sistema. */
export function mapearActivosWms(filas: Record<string, string>[]): FilaActivo[] {
  const g = new Map<string, { r: Record<string, string>; reab: number; iso: string | null; usuarios: Map<string, number> }>();
  for (const r of filas) {
    if (/^cancel/i.test(r["Estado de tarea"] ?? "")) continue;
    const ub = (r["Ubic destino"] ?? "").trim().toUpperCase(), sku = (r["Cod Alternat"] ?? "").trim();
    if (!ub || !sku) continue;
    const k = `${ub}|${sku}`, iso = fechaLima(r["Fe y Hr Crea"]);
    const v = g.get(k) ?? { r, reab: 0, iso, usuarios: new Map() };
    v.reab += num(r["Cantidad asignada"]) ?? 0;
    if (iso && (!v.iso || iso < v.iso)) v.iso = iso;
    const u = (r["Usuario Modificac"] ?? "").trim(); if (u) v.usuarios.set(u, (v.usuarios.get(u) ?? 0) + 1);
    g.set(k, v);
  }
  return [...g.values()].map(({ r, reab, iso, usuarios }) => {
    const ub = (r["Ubic destino"] ?? "").trim().toUpperCase();
    return {
      fecha: iso ? iso.slice(0, 10) : new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" }),
      auditor_asignado: null as string | null,
      area: /^MZ(\d)-/.test(ub) ? `MEZZANINE ${ub.match(/^MZ(\d)/)![1]}` : "",
      usuario_reabasto: [...usuarios].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
      turno: turnoReabasto(iso),
      producto: (r["Producto"] ?? "").replace(/^="?|"$/g, "") || null,
      descripcion: r["Descripcion"] || null,
      cod_alternat: (r["Cod Alternat"] ?? "").trim(),
      ubicacion: ub,
      cant_sistema: num(r["Cantidad actual"]),
      cant_fisica: null as number | null,
      observacion: null as string | null,
      cant_reabastecida: reab,
      hora_reabasto: iso,
    };
  });
}
