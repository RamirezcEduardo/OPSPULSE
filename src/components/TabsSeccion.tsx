"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, ClipboardCheck, TrendingUp } from "lucide-react";

export function TabsSeccion({ base, segunda = "Búsqueda", ruta = "buscar", primera = "Dashboard y carga", extra = [] }: { base: string; segunda?: string; ruta?: string; primera?: string; extra?: { ruta: string; label: string }[] }) {
  const p = usePathname();
  const tabs = [
    { href: base, label: primera, icon: BarChart3, activo: p === base },
    { href: `${base}/${ruta}`, label: segunda, icon: ClipboardCheck, activo: p.startsWith(`${base}/${ruta}`) },
    ...extra.map((e) => ({ href: `${base}/${e.ruta}`, label: e.label, icon: TrendingUp, activo: p.startsWith(`${base}/${e.ruta}`) })),
  ];
  return (
    <nav aria-label="Secciones" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }} className="mb-5 grid gap-1 rounded-xl bg-tarjeta p-1 sm:inline-grid sm:w-auto">
      {tabs.map((t) => (
        <Link key={t.href} href={t.href} aria-current={t.activo ? "page" : undefined}
          className={`flex h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold ${t.activo ? "bg-marca text-white" : "text-suave hover:text-texto"}`}>
          <t.icon size={16} /> {t.label}
        </Link>))}
    </nav>
  );
}
