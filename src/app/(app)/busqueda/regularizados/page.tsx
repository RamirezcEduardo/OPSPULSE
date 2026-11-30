import { createClient } from "@/lib/supabase/server";
import { fmtNum, fmtSoles } from "@/lib/formato";
import { Revertir } from "./Revertir";

export const dynamic = "force-dynamic";
const NOM: Record<string, string> = { perdidos: "Perdidos", sin_ubicacion: "Sin ubicación" };

export default async function Regularizados({ searchParams }: { searchParams: Promise<{ clas?: string; q?: string; tipo?: string }> }) {
  const sp = await searchParams;
  const s = await createClient();
  if (sp.tipo === "recuperado") return <Recuperados sp={sp} />;
  let q = s.from("v_bulto").select("id,clasificacion,nro_lpn,cod_alternat,descripcion,semana_calc,unidades_pendientes,valor_pendiente").eq("estado", "ajuste").limit(2000);
  if (sp.clas) q = q.eq("clasificacion", sp.clas);
  const { data } = await q;
  const ids = (data ?? []).map((x) => x.id as number);
  const { data: aj } = ids.length ? await s.from("bulto").select("id,ajuste_en,ajuste_comentario,ajuste_por").in("id", ids) : { data: [] };
  const per = [...new Set((aj ?? []).map((x) => x.ajuste_por).filter(Boolean))];
  const { data: pf } = per.length ? await s.from("perfil").select("id,nombre,usuario").in("id", per) : { data: [] };
  const nom = new Map((pf ?? []).map((p) => [p.id, p.nombre ?? p.usuario]));
  const info = new Map((aj ?? []).map((x) => [x.id, x]));
  const t = (sp.q ?? "").trim().toLowerCase();
  const r = (data ?? []).map((x) => ({ ...x, a: info.get(x.id) })).filter((x) => !t || `${x.nro_lpn} ${x.cod_alternat} ${x.descripcion}`.toLowerCase().includes(t))
    .sort((a, b) => String(b.a?.ajuste_en ?? "").localeCompare(String(a.a?.ajuste_en ?? "")));
  const inp = "h-10 rounded-lg border border-borde bg-tarjeta px-2 text-sm";
  return (
    <div className="flex flex-col gap-5">
      <header><p className="text-sm text-suave">Control de búsqueda de incidencias</p><h1 className="text-2xl font-extrabold">Regularizados</h1>
        <p className="text-sm text-suave">Bultos que salieron de pendientes por ajuste. Si alguno fue un error, tócalo en «Revertir» y vuelve a su lista (Perdidos o Sin ubicación).</p></header>
      <Tabs tipo="ajuste" />
      <form className="flex flex-wrap items-end gap-2">
        <select name="clas" defaultValue={sp.clas ?? ""} className={inp}><option value="">Todos</option><option value="perdidos">Perdidos</option><option value="sin_ubicacion">Sin ubicación</option></select>
        <input name="q" defaultValue={sp.q ?? ""} placeholder="Buscar LPN, SKU o descripción" className={`${inp} w-72`} />
        <button className="h-10 rounded-lg bg-marca px-4 text-sm font-semibold text-white">Ver</button>
      </form>
      <p className="text-sm"><b>{fmtNum(r.length)}</b> bultos en ajuste · <b>{fmtSoles(r.reduce((a, x) => a + Number(x.valor_pendiente ?? 0), 0))}</b></p>
      <div className="overflow-x-auto rounded-xl bg-tarjeta"><table className="w-full min-w-[900px] text-sm">
        <thead className="bg-grafito text-white"><tr>{["LPN", "Lista", "SKU · descripción", "Semana", "Und", "S/", "Pasado a ajuste", "Por", "Motivo", ""].map((h) => <th key={h} className="px-2 py-2 text-left font-semibold">{h}</th>)}</tr></thead>
        <tbody>{r.map((x) => (
          <tr key={x.id} className="border-b border-borde">
            <td className="px-2 py-2 font-mono text-xs">{x.nro_lpn}</td><td className="px-2 py-2">{NOM[x.clasificacion as string]}</td>
            <td className="max-w-72 truncate px-2 py-2">{x.cod_alternat} · {x.descripcion}</td><td className="px-2 py-2">{x.semana_calc}</td>
            <td className="px-2 py-2 tabular-nums">{fmtNum(Number(x.unidades_pendientes))}</td><td className="px-2 py-2 tabular-nums">{fmtSoles(Number(x.valor_pendiente))}</td>
            <td className="whitespace-nowrap px-2 py-2">{x.a?.ajuste_en ? new Date(x.a.ajuste_en).toLocaleString("es-PE", { timeZone: "America/Lima", dateStyle: "short", timeStyle: "short" }) : "—"}</td>
            <td className="px-2 py-2">{x.a?.ajuste_por ? nom.get(x.a.ajuste_por) ?? "—" : "—"}</td><td className="max-w-48 truncate px-2 py-2 text-suave">{x.a?.ajuste_comentario ?? ""}</td>
            <td className="px-2 py-2"><Revertir id={x.id} lpn={x.nro_lpn} /></td></tr>))}</tbody>
      </table>{!r.length && <p className="p-4 text-sm text-suave">No hay bultos en ajuste.</p>}</div>
    </div>
  );
}

function Tabs({ tipo }: { tipo: string }) {
  const t = (k: string, l: string) => <a href={`?tipo=${k}`} className={`rounded-lg px-4 py-2 text-sm font-semibold ${tipo === k ? "bg-marca text-white" : "text-suave hover:text-texto"}`}>{l}</a>;
  return <nav className="inline-flex w-fit gap-1 rounded-xl bg-tarjeta p-1">{t("ajuste", "Pasados a ajuste")}{t("recuperado", "Recuperaciones registradas")}</nav>;
}

async function Recuperados({ sp }: { sp: { clas?: string; q?: string } }) {
  const s = await createClient();
  const { data: rec } = await s.from("bulto_recuperacion").select("id,bulto_id,unidades,valor,ubicacion_encontrado,comentario,registrado_por,registrado_en").order("registrado_en", { ascending: false }).limit(1000);
  const bids = [...new Set((rec ?? []).map((x) => x.bulto_id))];
  const { data: bs } = bids.length ? await s.from("bulto").select("id,clasificacion,nro_lpn,cod_alternat,descripcion,estado").in("id", bids) : { data: [] };
  const per = [...new Set((rec ?? []).map((x) => x.registrado_por).filter(Boolean))];
  const { data: pf } = per.length ? await s.from("perfil").select("id,nombre,usuario").in("id", per) : { data: [] };
  const nom = new Map((pf ?? []).map((p) => [p.id, p.nombre ?? p.usuario]));
  const bm = new Map((bs ?? []).map((b) => [b.id, b]));
  const t = (sp.q ?? "").trim().toLowerCase();
  const r = (rec ?? []).map((x) => ({ ...x, b: bm.get(x.bulto_id) })).filter((x) => x.b && (!sp.clas || x.b.clasificacion === sp.clas) && (!t || `${x.b.nro_lpn} ${x.b.cod_alternat} ${x.b.descripcion}`.toLowerCase().includes(t)));
  const inp = "h-10 rounded-lg border border-borde bg-tarjeta px-2 text-sm";
  return (
    <div className="flex flex-col gap-5">
      <header><p className="text-sm text-suave">Control de búsqueda de incidencias</p><h1 className="text-2xl font-extrabold">Regularizados</h1>
        <p className="text-sm text-suave">Cada recuperación registrada. Si una se registró por error, «Revertir» la anula y el bulto vuelve a pendiente (o parcial si tiene otras recuperaciones).</p></header>
      <Tabs tipo="recuperado" />
      <form className="flex flex-wrap items-end gap-2"><input type="hidden" name="tipo" value="recuperado" />
        <select name="clas" defaultValue={sp.clas ?? ""} className={inp}><option value="">Todos</option><option value="perdidos">Perdidos</option><option value="sin_ubicacion">Sin ubicación</option></select>
        <input name="q" defaultValue={sp.q ?? ""} placeholder="Buscar LPN, SKU o descripción" className={`${inp} w-72`} />
        <button className="h-10 rounded-lg bg-marca px-4 text-sm font-semibold text-white">Ver</button>
      </form>
      <p className="text-sm"><b>{fmtNum(r.length)}</b> recuperaciones · <b>{fmtNum(r.reduce((a, x) => a + Number(x.unidades ?? 0), 0))}</b> und · <b>{fmtSoles(r.reduce((a, x) => a + Number(x.valor ?? 0), 0))}</b></p>
      <div className="overflow-x-auto rounded-xl bg-tarjeta"><table className="w-full min-w-[960px] text-sm">
        <thead className="bg-grafito text-white"><tr>{["LPN", "Lista", "SKU · descripción", "Und", "S/", "Encontrado en", "Estado del bulto", "Registrado", "Por", "Comentario", ""].map((h) => <th key={h} className="px-2 py-2 text-left font-semibold">{h}</th>)}</tr></thead>
        <tbody>{r.map((x) => (
          <tr key={x.id} className="border-b border-borde">
            <td className="px-2 py-2 font-mono text-xs">{x.b!.nro_lpn}</td><td className="px-2 py-2">{NOM[x.b!.clasificacion as string]}</td>
            <td className="max-w-64 truncate px-2 py-2">{x.b!.cod_alternat} · {x.b!.descripcion}</td>
            <td className="px-2 py-2 tabular-nums">{fmtNum(Number(x.unidades))}</td><td className="px-2 py-2 tabular-nums">{fmtSoles(Number(x.valor ?? 0))}</td>
            <td className="px-2 py-2 font-mono text-xs">{x.ubicacion_encontrado ?? "—"}</td><td className="px-2 py-2">{x.b!.estado}</td>
            <td className="whitespace-nowrap px-2 py-2">{x.registrado_en ? new Date(x.registrado_en).toLocaleString("es-PE", { timeZone: "America/Lima", dateStyle: "short", timeStyle: "short" }) : "—"}</td>
            <td className="px-2 py-2">{x.registrado_por ? nom.get(x.registrado_por) ?? "—" : "—"}</td><td className="max-w-48 truncate px-2 py-2 text-suave">{x.comentario ?? ""}</td>
            <td className="px-2 py-2"><Revertir id={x.id} lpn={x.b!.nro_lpn} tipo="recuperado" /></td></tr>))}</tbody>
      </table>{!r.length && <p className="p-4 text-sm text-suave">No hay recuperaciones registradas.</p>}</div>
    </div>
  );
}
