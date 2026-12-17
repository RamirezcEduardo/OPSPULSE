"use client";

import { CartesianGrid, Legend, Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const PALETA = ["#E11D2E", "#3B82F6", "#22C55E", "#F97316", "#8B5CF6", "#14B8A6", "#EAB308", "#EC4899", "#6B7280", "#0EA5E9", "#84CC16", "#A855F7"];
const n = (v: number) => v.toLocaleString("en-US");

/** Ubicaciones ocupadas por carga; `alertas` = fechas (x) marcadas como reporte incompleto. */
export function GraficoEvo({ titulo, datos, series, alertas = [], alto = 280 }: {
  titulo: string; datos: Record<string, string | number | null>[]; series: string[]; alertas?: string[]; alto?: number;
}) {
  return (
    <section className="rounded-xl bg-tarjeta p-5">
      <h2 className="mb-3 font-semibold">{titulo}</h2>
      {!datos.length ? <p className="text-sm text-suave">Sin datos.</p> : (
        <div style={{ height: alto }}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={datos} margin={{ top: 18, right: 16, left: 4, bottom: 4 }}>
              <CartesianGrid stroke="currentColor" strokeOpacity={0.1} vertical={false} />
              {alertas.map((x) => <ReferenceArea key={x} x1={x} x2={x} fill="#FBBF24" fillOpacity={0.35} label={{ value: "⚠ reporte incompleto", position: "top", fontSize: 10, fill: "#B45309" }} />)}
              <XAxis dataKey="x" tick={{ fontSize: 11, fill: "currentColor" }} interval="preserveStartEnd" />
              <YAxis domain={[0, "auto"]} tickFormatter={n} tick={{ fontSize: 11, fill: "currentColor" }} width={52} />
              <Tooltip formatter={(v: number) => n(v)} contentStyle={{ fontSize: 12 }} />
              {series.length > 1 && <Legend wrapperStyle={{ fontSize: 11 }} />}
              {series.map((k, i) => <Line key={k} dataKey={k} type="linear" isAnimationActive={false} stroke={PALETA[i % PALETA.length]} strokeWidth={2.5} dot={{ r: 3 }} />)}
            </LineChart>
          </ResponsiveContainer>
        </div>)}
    </section>
  );
}
