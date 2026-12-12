import { fechaLima } from "./csv";

/** Auditoría VAS línea a línea (WMS lpnauddtl): todas las líneas auditadas, con y sin diferencia. Solo columnas útiles. */
export const COLS_VAS_LINEA = ["Nro LPN", "Usua Pick", "Cod Alternat", "Cantidad actual"];
export function mapearVasLinea(filas: Record<string, string>[]) {
  const k = (r: Record<string, string>, re: RegExp) => { const c = Object.keys(r).find((x) => re.test(x)); return c ? r[c] ?? "" : ""; };
  const n = (v: string) => { const x = Number(String(v ?? "").replace(/,/g, "")); return Number.isFinite(x) ? x : 0; };
  const t = (v: string | undefined) => (v ?? "").trim() || null;
  const vistos = new Map<string, number>();
  return filas.map((r) => ({
    nro_lpn: (r["Nro LPN"] ?? "").trim(), ola: t(r["Nro OLA"]), auditor: t(k(r, /^Usuario de auditor/i)), picker: t(r["Usua Pick"]),
    cod_alternat: (r["Cod Alternat"] ?? "").trim(), descripcion: t(r["Descripcion"]),
    cant_auditoria: n(k(r, /^Cantidad de auditor/i)), cant_sistema: n(r["Cantidad actual"]),
    fecha: fechaLima(k(r, /^Registro de hora de auditor/i)),
    ubicacion: t(r["Ubicaciones"]), area: t(r["ubic_area"]), sub_area: t(r["sub_area"]),
  })).filter((x) => x.nro_lpn && x.cod_alternat && x.fecha)
    .map((x) => { const c = `${x.nro_lpn}|${x.cod_alternat}|${x.fecha}`, l = (vistos.get(c) ?? 0) + 1; vistos.set(c, l); return { ...x, linea: l }; });
}
export type FilaVasLinea = ReturnType<typeof mapearVasLinea>[number];

/** Envío compacto: filas como arreglos y la descripción una sola vez por SKU. */
export function compactarVasLinea(filas: FilaVasLinea[]) {
  const d: Record<string, string> = {};
  const f = filas.map((x) => { if (x.descripcion) d[x.cod_alternat] = x.descripcion;
    return [x.nro_lpn, x.ola, x.auditor, x.picker, x.cod_alternat, x.cant_auditoria, x.cant_sistema, x.fecha, x.ubicacion, x.area, x.sub_area, x.linea]; });
  return { d, f };
}
export type LoteVasLinea = ReturnType<typeof compactarVasLinea>;
