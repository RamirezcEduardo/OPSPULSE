import { exigirAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Editor } from "./Editor";

export const dynamic = "force-dynamic";

export default async function Costos() {
  await exigirAdmin();
  const s = await createClient();
  const { data } = await s.rpc("skus_sin_costo");
  return (
    <div className="flex flex-col gap-5">
      <header><p className="text-sm text-suave">Configuración</p><h1 className="text-2xl font-extrabold">Costos unitarios</h1>
        <p className="text-sm text-suave">Valor unitario de cada SKU, usado para valorizar bolsa, búsqueda, VAS y auditorías.</p></header>
      <Editor sinCosto={(data ?? []) as never} />
    </div>
  );
}
