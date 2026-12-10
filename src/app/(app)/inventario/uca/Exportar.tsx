"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import * as XLSX from "xlsx";
import { ucaDetalle, type FilaDetalle } from "./actions";

const zona = (p: string) => (/^CA-0[23]$/.test(p) ? "CONSUMO" : p.startsWith("BA") ? "TRILA 1" : p.startsWith("DA") ? "TRILA 2" : "CA (otros)");

/** Excel para gerencia: resumen por zona/pasillo/altura + detalle por posición con SKU, descripción y cantidades. */
export function Exportar({ corte }: { corte: string | null }) {
  const [paso, setPaso] = useState<string | null>(null);
  async function bajar() {
    const todo: FilaDetalle[] = [];
    for (let i = 0; ; i += 1000) { setPaso(`Leyendo posiciones ${todo.length.toLocaleString("es-PE")}…`); const x = await ucaDetalle(i); todo.push(...x); if (x.length < 1000) break; }
    setPaso("Armando Excel…");
    const det = todo.map((f) => ({ "Ubicación": f.ubicacion, "Área": f.area, "Zona": zona(f.pasillo), "Pasillo": f.pasillo, "Bahía": f.bahia, "Nivel": f.nivel, "Altura": f.altura ?? "", "Estado": f.estado,
      "Cod Alternat": f.cod_alternat ?? "", "Descripción": f.descripcion ?? "", "Unidades": Number(f.unidades), "LPN": f.lpns, "N° SKUs": f.skus, "Cuenta en UCA": zona(f.pasillo) === "CONSUMO" ? "No (consumo)" : f.cuenta_uca }));
    const g = new Map<string, { Zona: string; Pasillo: string; Altura: string; Posiciones: number; Ocupadas: number; Unidades: number }>();
    todo.forEach((f) => { const k = `${f.pasillo}|${f.altura}`; const v = g.get(k) ?? { Zona: zona(f.pasillo), Pasillo: f.pasillo, Altura: f.altura ?? "", Posiciones: 0, Ocupadas: 0, Unidades: 0 };
      v.Posiciones++; if (f.estado === "OCUPADA") v.Ocupadas++; v.Unidades += Number(f.unidades); g.set(k, v); });
    const res = [...g.values()].sort((a, b) => a.Altura.localeCompare(b.Altura) || a.Pasillo.localeCompare(b.Pasillo)).map((r) => ({ ...r, Libres: r.Posiciones - r.Ocupadas, "UCA %": r.Posiciones ? Math.round((r.Ocupadas / r.Posiciones) * 10000) / 100 : 0 }));
    const wb = XLSX.utils.book_new();
    const w1 = XLSX.utils.json_to_sheet(res); w1["!cols"] = [{ wch: 12 }, { wch: 9 }, { wch: 7 }, { wch: 11 }, { wch: 10 }, { wch: 12 }, { wch: 9 }, { wch: 8 }];
    const w2 = XLSX.utils.json_to_sheet(det); w2["!cols"] = [{ wch: 18 }, { wch: 6 }, { wch: 11 }, { wch: 8 }, { wch: 6 }, { wch: 6 }, { wch: 7 }, { wch: 10 }, { wch: 12 }, { wch: 42 }, { wch: 10 }, { wch: 6 }, { wch: 8 }, { wch: 24 }];
    w2["!autofilter"] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: det.length, c: 13 } }) };
    XLSX.utils.book_append_sheet(wb, w1, "Resumen pasillo-altura");
    XLSX.utils.book_append_sheet(wb, w2, "Base de datos");
    XLSX.writeFile(wb, `UCA_detalle_${(corte ?? new Date().toISOString()).slice(0, 10)}.xlsx`);
    setPaso(null);
  }
  return (
    <button onClick={bajar} disabled={!!paso} className="flex h-11 items-center gap-2 rounded-lg border border-borde px-4 text-sm font-semibold disabled:opacity-60">
      <Download size={16} /> {paso ?? "Descargar Excel con detalle"}
    </button>);
}
