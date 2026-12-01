import { fechaLima } from "./csv";

/** Auditoría VAS (WMS): solo las columnas que usa el dashboard. La ubicación se guarda como área (se resuelve en la base). */
export const COLS_VAS = ["Nro LPN", "Cod Alternat", "Picker"];
export function mapearVas(filas: Record<string, string>[]) {
  const k = (r: Record<string, string>, re: RegExp) => { const c = Object.keys(r).find((x) => re.test(x)); return c ? r[c] : ""; };
  const n = (v: string) => { const x = Number(String(v ?? "").replace(/,/g, "")); return Number.isFinite(x) ? x : 0; };
  const vistos = new Map<string, number>();
  return filas.map((r) => ({
    nro_lpn: (r["Nro LPN"] ?? "").trim(),
    cod_alternat: (r["Cod Alternat"] ?? "").trim(),
    descripcion: (r["Descripcion"] ?? "").trim() || null,
    cant_auditoria: n(k(r, /^Cantidad de auditor/i)),
    cant_actual: n(r["Cantidad actual"]),
    fecha: fechaLima(k(r, /^Registro de hora de auditor/i)),
    ubicacion: k(r, /^Ubicaci/i).trim() || null,
    picker: (r["Picker"] ?? "").trim() || null,
  })).filter((x) => x.nro_lpn && x.cod_alternat && x.fecha)
    // Misma bansa + SKU + minuto pueden ser dos líneas distintas (otra ola): se numeran para no perder ninguna.
    .map((x) => { const k = `${x.nro_lpn}|${x.cod_alternat}|${x.fecha}`, l = (vistos.get(k) ?? 0) + 1; vistos.set(k, l); return { ...x, linea: l }; });
}
export type FilaVas = ReturnType<typeof mapearVas>[number];
