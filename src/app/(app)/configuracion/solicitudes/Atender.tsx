"use client";

import { useTransition } from "react";
import { marcarAtendido } from "./actions";

export function Atender({ id, atendido }: { id: number; atendido: boolean }) {
  const [p, start] = useTransition();
  return (
    <button disabled={p} onClick={() => start(async () => { await marcarAtendido(id, !atendido); })}
      className={`h-8 rounded-lg px-3 text-xs font-semibold ${atendido ? "border border-borde text-suave" : "bg-marca text-white"} disabled:opacity-50`}>
      {atendido ? "Reabrir" : "Marcar atendido"}
    </button>
  );
}
