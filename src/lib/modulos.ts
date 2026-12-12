export type Nivel = "ninguno" | "ver" | "registrar" | "editar";
export const NIVELES: { v: Nivel; t: string }[] = [
  { v: "ninguno", t: "Sin acceso" }, { v: "ver", t: "Ver" }, { v: "registrar", t: "Registrar" }, { v: "editar", t: "Editar / cargar" },
];
export const ORDEN: Record<Nivel, number> = { ninguno: 0, ver: 1, registrar: 2, editar: 3 };

export type Item = { href: string; label: string; beta?: boolean; cliente?: boolean };
/** Menú por etapa de la cadena de suministro. beta = maqueta con datos DEMO; cliente = hecho a pedido del cliente actual. */
export const GRUPOS: { titulo: string; items: Item[] }[] = [
  { titulo: "Torre de control", items: [
    { href: "/beta/torre", label: "Tablero ejecutivo", beta: true },
    { href: "/beta/alertas", label: "Alertas inteligentes", beta: true },
    { href: "/beta/trazabilidad", label: "Trazabilidad punta a punta", beta: true },
  ] },
  { titulo: "Planificación", items: [
    { href: "/beta/planificacion", label: "Demanda y S&OP", beta: true },
  ] },
  { titulo: "Compras", items: [
    { href: "/beta/compras", label: "Órdenes y proveedores", beta: true },
  ] },
  { titulo: "Comercio exterior", items: [
    { href: "/beta/comex", label: "Embarques y aduanas", beta: true },
    { href: "/beta/landed-cost", label: "Costeo de importación", beta: true },
  ] },
  { titulo: "Recepción", items: [
    { href: "/operaciones/recepcion", label: "Recepción (ASN)" },
  ] },
  { titulo: "Almacén e inventario", items: [
    { href: "/inventario/bolsa", label: "Bolsa de inventario", cliente: true },
    { href: "/inventario/eru", label: "ERU / ERI" },
    { href: "/inventario/cruces", label: "Consultor de cruces" },
    { href: "/inventario/uca", label: "UCA almacén" },
    { href: "/inventario/merma", label: "Merma" },
    { href: "/inventario/vas", label: "VAS" },
    { href: "/inventario/shortpick", label: "Evolutivo shortpick" },
    { href: "/inventario/5s", label: "Auditoría 5S" },
    { href: "/inventario/incidencias", label: "Incidencias" },
    { href: "/operaciones/almacen", label: "Auditoría de almacén" },
    { href: "/operaciones/reabasto", label: "Auditoría de reabasto" },
    { href: "/beta/fefo", label: "Vencimientos y lotes", beta: true },
  ] },
  { titulo: "Operación interna", items: [
    { href: "/operaciones/picking", label: "Picking" },
    { href: "/beta/personal", label: "Personal y asistencia", beta: true },
    { href: "/beta/movil", label: "App móvil de operación", beta: true },
  ] },
  { titulo: "Búsqueda de incidencias", items: [
    { href: "/busqueda/resumen", label: "Resumen" },
    { href: "/busqueda/perdidos", label: "Perdidos" },
    { href: "/busqueda/sin-ubicacion", label: "Sin ubicación" },
    { href: "/busqueda/regularizados", label: "Regularizados" },
    { href: "/busqueda/shortpick", label: "Shortpick" },
  ] },
  { titulo: "Distribución", items: [
    { href: "/operaciones/despacho", label: "Despacho" },
    { href: "/beta/otif", label: "OTIF y transporte", beta: true },
    { href: "/beta/flota", label: "Gestión de flota", beta: true },
  ] },
  { titulo: "Logística inversa", items: [
    { href: "/beta/devoluciones", label: "Devoluciones y canjes", beta: true },
  ] },
  { titulo: "Control y finanzas", items: [
    { href: "/beta/lectura-ia", label: "Carga inteligente (IA)", beta: true },
    { href: "/beta/facturacion", label: "Facturación 3PL", beta: true },
    { href: "/beta/portal", label: "Portal del cliente", beta: true },
    { href: "/beta/calidad", label: "Calidad y BPA / BPD", beta: true },
    { href: "/beta/integraciones", label: "Integraciones", beta: true },
    { href: "/cargas", label: "Cargas y correcciones" },
  ] },
];
export const MODULOS = GRUPOS.flatMap((g) => g.items);
export const esBeta = (href: string | null) => !!href && href.startsWith("/beta/");

/** Módulo al que pertenece una ruta (el href más largo que sea prefijo). */
export const moduloDe = (path: string) =>
  MODULOS.filter((m) => path === m.href || path.startsWith(m.href + "/")).sort((a, b) => b.href.length - a.href.length)[0]?.href ?? null;

/** Pantallas de registro (formularios móviles) dentro de un módulo. */
export const esRegistro = (path: string) => /\/(buscar|validar|auditar|registrar)(\/|$)/.test(path);
