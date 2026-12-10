import Link from "next/link";
import { exigirAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Activo, NuevoCliente } from "./ui";

export const dynamic = "force-dynamic";

export default async function Clientes() {
  await exigirAdmin();
  const s = await createClient();
  const [{ data: cs }, { data: us }] = await Promise.all([s.from("cliente").select("*").order("razon_social"), s.from("perfil").select("cliente_ruc")]);
  const n = new Map<string, number>(); (us ?? []).forEach((u) => u.cliente_ruc && n.set(u.cliente_ruc, (n.get(u.cliente_ruc) ?? 0) + 1));
  const th = "border-b border-borde px-2 py-2 text-left font-medium text-suave";
  return (
    <div className="flex flex-col gap-5">
      <header><Link href="/configuracion" className="text-sm text-suave hover:text-marca">← Configuración</Link><h1 className="text-2xl font-extrabold">Clientes</h1>
        <p className="text-sm text-suave">Empresas a las que se les da servicio. Luego, en Usuarios, asocia cada usuario a su cliente.</p></header>
      <NuevoCliente />
      <section className="rounded-xl bg-tarjeta p-5">
        <h2 className="mb-3 font-semibold">{(cs ?? []).length} clientes</h2>
        <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-sm">
          <thead><tr>{["RUC", "Razón social", "Nombre corto", "SUNAT", "Usuarios", "Estado"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
          <tbody>{(cs ?? []).map((c) => (
            <tr key={c.ruc} className="border-b border-borde"><td className="px-2 py-2 font-mono text-xs">{c.ruc}</td><td className="px-2 py-2 font-medium">{c.razon_social}</td><td className="px-2 py-2">{c.nombre_corto ?? "—"}</td>
              <td className="px-2 py-2 text-xs text-suave">{[c.estado_sunat, c.condicion_sunat].filter(Boolean).join(" · ") || "—"}</td><td className="px-2 py-2">{n.get(c.ruc) ?? 0}</td><td className="px-2 py-2"><Activo ruc={c.ruc} activo={c.activo} /></td></tr>))}</tbody>
        </table>{!(cs ?? []).length && <p className="p-3 text-sm text-suave">Aún no hay clientes.</p>}</div>
      </section>
    </div>
  );
}
