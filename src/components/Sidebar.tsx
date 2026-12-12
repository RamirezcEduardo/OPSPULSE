"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useTema } from "@/components/Tema";
import { ChevronDown, ChevronRight, LogOut, Menu, Moon, Settings, Sun, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { GRUPOS } from "@/lib/modulos";

export function Sidebar({ nombre, rol, esAdmin, ocultos = [] }: { nombre: string; rol: string; esAdmin: boolean; ocultos?: string[] }) {
  const path = usePathname();
  // Grupos cerrados por defecto; solo se abre el que contiene la página actual.
  const contiene = (lista: { href: string }[]) => lista.some((i) => path === i.href || path.startsWith(i.href + "/"));
  const [abiertos, setAbiertos] = useState<Set<string>>(() => new Set(GRUPOS.filter((g) => contiene(g.items)).map((g) => g.titulo)));
  const alternar = (t: string) => setAbiertos((s) => { const n = new Set(s); if (n.has(t)) n.delete(t); else n.add(t); return n; });
  const [movil, setMovil] = useState(false);
  const activo = (h: string) => path === h || path.startsWith(h + "/");
  const enlace = (h: string, sub = false) =>
    `block rounded-lg px-3 ${sub ? "py-2.5" : "py-3"} text-sm ${
      activo(h) ? "bg-marca text-white font-semibold" : "text-neutral-200 hover:bg-white/10"
    }`;

  const { oscuro, cambiar: cambiarTema } = useTema();

  async function salir() {
    await createClient().auth.signOut();
    window.location.href = "/login";
  }

  return (
    <aside className="bg-grafito text-white md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col">
      <div className="flex items-center justify-between px-4 py-4 md:py-6">
        <Link href="/" aria-label="Inicio">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo_blanco.svg" alt="OpsPulse" className="h-10 w-auto" />
        </Link>
        <button className="md:hidden p-2" aria-label={movil ? "Cerrar menú" : "Abrir menú"} onClick={() => setMovil(!movil)}>
          {movil ? <X /> : <Menu />}
        </button>
      </div>
      <nav aria-label="Menú principal" className={`${movil ? "flex" : "hidden"} md:flex flex-col gap-1 px-3 pb-4 md:min-h-0 md:flex-1 md:overflow-y-auto`}>
        {GRUPOS.map((g, gi) => { const items = g.items.filter((i) => (esAdmin || !i.beta) && !ocultos.includes(i.href)); if (!items.length) return null; const ab = abiertos.has(g.titulo); return (
          <div key={g.titulo} className={gi ? "mt-1.5" : ""}>
            <button onClick={() => alternar(g.titulo)} aria-expanded={ab}
              className="flex w-full items-center justify-between gap-2 rounded-lg bg-white/10 px-3 py-2.5 text-left text-sm font-semibold">
              {g.titulo} {ab ? <ChevronDown size={16} className="shrink-0" /> : <ChevronRight size={16} className="shrink-0" />}
            </button>
            {ab && (
              <div className="ml-3 mt-0.5 flex flex-col gap-0.5 border-l border-white/20 pl-3">
                {items.map((i) => (
                  <Link key={i.href} href={i.href} className={`${enlace(i.href, true)} flex items-center justify-between gap-2`} onClick={() => setMovil(false)}>
                    <span>{i.label}</span>
                    {i.beta && <span className="rounded bg-sky-500/80 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">Beta</span>}
                    {i.cliente && <span className="rounded bg-white/20 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">Cliente</span>}
                  </Link>))}
              </div>)}
          </div>); })}
      </nav>
        <div className={`${movil ? "block" : "hidden"} md:block mx-3 mb-3 mt-1 shrink-0 rounded-xl bg-white/5 p-3 text-sm`}>
          <div className="flex items-center gap-3 px-1 pb-3">
            <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-marca font-bold">
              {nombre.trim().charAt(0).toUpperCase() || "?"}
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold">{nombre}</p>
              <p className="text-xs text-neutral-300">{rol}</p>
            </div>
          </div>
          <div className="flex flex-col gap-0.5 border-t border-white/15 pt-2">
            <button onClick={cambiarTema} className="flex items-center gap-2 rounded-lg px-2 py-2.5 text-neutral-200 hover:bg-white/10">
              {oscuro ? <Sun size={16} /> : <Moon size={16} />} {oscuro ? "Tema claro" : "Tema oscuro"}
            </button>
            {esAdmin && (
              <Link href="/configuracion" onClick={() => setMovil(false)}
                className={`flex items-center gap-2 rounded-lg px-2 py-2.5 ${activo("/configuracion") ? "bg-marca text-white" : "text-neutral-200 hover:bg-white/10"}`}>
                <Settings size={16} /> Configurar
              </Link>
            )}
            <button onClick={salir} className="flex items-center gap-2 rounded-lg px-2 py-2.5 text-neutral-200 hover:bg-white/10">
              <LogOut size={16} /> Cerrar sesión
            </button>
          </div>
        </div>
    </aside>
  );
}
