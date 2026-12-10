"use client";

import { useActionState, useState, useTransition } from "react";
import { ROLES, type Rol } from "@/lib/roles";
import { asociarCliente, cambiarAcceso, cambiarRol, crearUsuario, nuevaClave, editarUsuario } from "./actions";

const campo = "h-11 rounded-lg border border-borde bg-tarjeta px-3";

export function CrearUsuario() {
  const [estado, accion, enviando] = useActionState(crearUsuario, null);
  return (
    <form action={accion} className="rounded-xl bg-tarjeta p-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <h2 className="font-semibold sm:col-span-2 lg:col-span-3">Nuevo usuario</h2>
      <label className="flex flex-col gap-1 text-sm">Nombre<input name="nombre" required className={campo} /></label>
      <label className="flex flex-col gap-1 text-sm">Usuario<input name="usuario" required autoCapitalize="none" placeholder="ej. eramirezc" className={campo} /></label>
      <label className="flex flex-col gap-1 text-sm">Puesto<input name="puesto" className={campo} /></label>
      <label className="flex flex-col gap-1 text-sm">DNI<input name="dni" inputMode="numeric" className={campo} /></label>
      <label className="flex flex-col gap-1 text-sm">Rol
        <select name="rol" defaultValue="lectura" className={campo}>
          {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm">Contraseña inicial<input name="password" type="text" minLength={8} required className={campo} /></label>
      <div className="flex items-end">
        <button disabled={enviando} className="h-11 w-full rounded-lg bg-marca font-semibold text-white hover:bg-marca-oscuro disabled:opacity-60">
          {enviando ? "Creando…" : "Crear usuario"}
        </button>
      </div>
      {estado && (
        <p role="status" className={`text-sm sm:col-span-2 lg:col-span-3 ${estado.ok ? "text-green-700 dark:text-green-400" : "text-marca-oscuro"}`}>{estado.mensaje}</p>
      )}
    </form>
  );
}

type U = { id: string; usuario: string; nombre: string; dni: string; puesto: string; rol: string; activo: boolean; ultimo: string; cliente_ruc: string };

export function FilaUsuario({ u, esYo, clientes = [] }: { u: U; esYo: boolean; clientes?: { ruc: string; nombre: string }[] }) {
  const [pendiente, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  const [ed, setEd] = useState<{ nombre: string; dni: string; puesto: string } | null>(null);
  const inp = "h-9 w-full rounded-lg border border-borde bg-tarjeta px-2";
  const correr = (fn: () => Promise<unknown>) =>
    start(async () => {
      setMsg(null);
      try { await fn(); } catch (e) { setMsg(e instanceof Error ? e.message : "Error"); }
    });

  return (
    <tr className={`border-b border-borde ${pendiente ? "opacity-60" : ""}`}>
      <td className="px-2 py-2 font-medium">{ed ? <input aria-label="Nombre" value={ed.nombre} onChange={(e) => setEd({ ...ed, nombre: e.target.value })} className={inp} /> : <>{u.nombre || "—"}{esYo && <span className="ml-1 text-xs text-suave">(tú)</span>}</>}</td>
      <td className="px-2 py-2">{u.usuario}</td>
      <td className="px-2 py-2">{ed ? <input aria-label="DNI" inputMode="numeric" value={ed.dni} onChange={(e) => setEd({ ...ed, dni: e.target.value })} className={`${inp} w-28`} /> : u.dni || "—"}</td>
      <td className="px-2 py-2">{ed ? <input aria-label="Puesto" value={ed.puesto} onChange={(e) => setEd({ ...ed, puesto: e.target.value })} className={inp} /> : u.puesto || "—"}</td>
      <td className="px-2 py-2">
        <select aria-label={`Rol de ${u.usuario}`} defaultValue={u.rol} disabled={esYo}
          onChange={(e) => correr(() => cambiarRol(u.id, e.target.value as Rol))}
          className="h-9 rounded-lg border border-borde bg-tarjeta px-2">
          {Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </td>
      <td className="px-2 py-2">
        <select aria-label={`Cliente de ${u.usuario}`} defaultValue={u.cliente_ruc} onChange={(e) => correr(async () => { const r = await asociarCliente(u.id, e.target.value); setMsg(r.mensaje); })}
          className="h-9 max-w-48 rounded-lg border border-borde bg-tarjeta px-2">
          <option value="">— Sin cliente —</option>{clientes.map((c) => <option key={c.ruc} value={c.ruc}>{c.nombre}</option>)}
        </select>
      </td>
      <td className="px-2 py-2">{u.ultimo}</td>
      <td className="px-2 py-2">
        <button disabled={esYo} onClick={() => correr(() => cambiarAcceso(u.id, !u.activo))}
          className={`rounded-full px-3 py-1 text-xs font-semibold ${u.activo ? "bg-green-100 text-green-800" : "bg-neutral-200 text-neutral-700"} disabled:opacity-50`}>
          {u.activo ? "Activo" : "Desactivado"}
        </button>
      </td>
      <td className="px-2 py-2">
        <div className="flex flex-wrap gap-3">
        {ed ? <>
          <button className="text-xs font-semibold text-green-700 hover:underline" onClick={() => correr(async () => { const r = await editarUsuario(u.id, ed.nombre, ed.dni, ed.puesto); setMsg(r.mensaje); if (r.ok) setEd(null); })}>Guardar</button>
          <button className="text-xs text-suave hover:underline" onClick={() => setEd(null)}>Cancelar</button>
        </> : <button className="text-xs font-semibold text-marca hover:underline" onClick={() => setEd({ nombre: u.nombre ?? "", dni: u.dni ?? "", puesto: u.puesto ?? "" })}>Editar</button>}
        <button className="text-xs text-marca hover:underline" onClick={() => {
          const p = prompt(`Nueva contraseña para ${u.usuario} (mín. 8 caracteres)`);
          if (p) correr(async () => { const r = await nuevaClave(u.id, p); setMsg(r.mensaje); });
        }}>Cambiar contraseña</button>
        </div>
        {msg && <p role="status" className="text-xs text-suave">{msg}</p>}
      </td>
    </tr>
  );
}
