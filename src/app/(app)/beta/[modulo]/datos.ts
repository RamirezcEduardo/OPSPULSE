/** Maquetas DEMO de los módulos en desarrollo: datos ficticios para mostrar a clientes y armar propuestas. */
export type Kpi = { t: string; v: string; s?: string; e?: "ok" | "alerta" | "mal" };
export type Beta = {
  titulo: string; etapa: string; problema: string; kpis: Kpi[];
  barras?: { titulo: string; datos: [string, number][]; pct?: boolean; soles?: boolean };
  linea?: { titulo: string; series: string[]; datos: Record<string, string | number>[] };
  tabla?: { titulo: string; cols: string[]; filas: (string | number)[][]; estadoCol?: number };
  traza?: { titulo: string; pasos: { t: string; f: string; d: string; ok: boolean | null }[] };
  datos: string[]; beneficios: string[];
};
const sem = ["S43", "S44", "S45", "S46", "S47", "S48"];

export const BETAS: Record<string, Beta> = {
  torre: {
    titulo: "Torre de control", etapa: "Torre de control",
    problema: "Una sola pantalla con la salud de toda la cadena: lo que está en riesgo hoy y quién debe actuar.",
    kpis: [{ t: "OTIF semana", v: "94.20%", s: "meta 97%", e: "alerta" }, { t: "ERU", v: "95.75%", s: "meta 95%", e: "ok" }, { t: "Bolsa vs tolerancia", v: "70.30%", s: "S/ 7,978 de margen", e: "alerta" },
      { t: "Embarques en tránsito", v: "6", s: "2 con ETA atrasada", e: "alerta" }, { t: "UCA", v: "82.38%", s: "DA", e: "ok" }, { t: "Pedidos en riesgo hoy", v: "37", s: "cierre picking 21:40", e: "mal" }],
    linea: { titulo: "Indicadores clave por semana (%)", series: ["OTIF", "ERU", "Fill rate proveedor"], datos: sem.map((x, i) => ({ x, OTIF: [92.1, 93.4, 95.0, 94.8, 93.9, 94.2][i], ERU: [96.1, 93.6, 93.0, 94.5, 94.4, 95.8][i], "Fill rate proveedor": [88, 90, 91.5, 89.7, 92.3, 93.1][i] })) },
    tabla: { titulo: "Alertas activas", cols: ["Alerta", "Área", "Responsable", "Desde", "Estado"], estadoCol: 4, filas: [
      ["Contenedor MSCU4471220: 2 días libres restantes", "Comercio exterior", "Agente de aduana", "05/12", "Crítico"],
      ["Knapp manual: ERU 51.55% en S49", "Inventario", "Sup. Knapp", "02/12", "Crítico"],
      ["OC 4500123 con 9 días de atraso", "Compras", "Comprador", "29/11", "En curso"],
      ["Ruta Norte: 3 locales sin POD", "Distribución", "Transportista", "08/12", "En curso"],
      ["Lote L2401 vence en 25 días (1,240 und)", "Almacén", "Control inventario", "07/12", "Atendido"]] },
    datos: ["Los indicadores que ya calcula OpsPulse (ERU, bolsa, UCA, picking)", "Embarques, OC y despachos de los módulos nuevos", "Metas por indicador"],
    beneficios: ["Decisiones del día en un minuto", "Alertas por correo/WhatsApp al responsable", "Mismo tablero para el cliente y para la operación"] },
  planificacion: {
    titulo: "Demanda y S&OP", etapa: "Planificación",
    problema: "Pronosticar la demanda por SKU y canal y cruzarla con la capacidad de almacén, personal y transporte.",
    kpis: [{ t: "Precisión del pronóstico", v: "86.40%", s: "MAPE 13.6%", e: "ok" }, { t: "SKU en quiebre proyectado", v: "48", s: "próximas 4 semanas", e: "alerta" }, { t: "Cobertura promedio", v: "21 días", s: "meta 15–30", e: "ok" },
      { t: "Sobrestock", v: "S/ 312,400", s: "> 90 días de cobertura", e: "mal" }],
    linea: { titulo: "Demanda real vs pronóstico (unidades, miles)", series: ["Real", "Pronóstico"], datos: sem.map((x, i) => ({ x, Real: [412, 398, 455, 470, 520, 498][i], Pronóstico: [405, 410, 440, 480, 505, 510][i] })) },
    tabla: { titulo: "SKU con riesgo de quiebre", cols: ["SKU", "Descripción", "Stock", "Venta/día", "Cobertura", "Estado"], estadoCol: 5, filas: [
      ["829980", "H&S SH 3ACT FCOX375ML", 1240, 210, "5.9 días", "Crítico"], ["143662", "SENSIBIO H2O 250ML", 880, 95, "9.3 días", "En curso"], ["101070", "BEPANTHEN CR TBOX30G", 3100, 120, "25.8 días", "Atendido"]] },
    datos: ["Ventas o despachos históricos por SKU (24 meses ideal)", "Stock actual y en tránsito", "Calendario de promociones"],
    beneficios: ["Menos quiebres y menos sobrestock", "Plan de personal y espacio por semana", "Base para el sugerido de compra"] },
  compras: {
    titulo: "Órdenes y proveedores", etapa: "Compras",
    problema: "Seguir cada orden de compra hasta que entra al almacén y medir a los proveedores con datos reales de recepción.",
    kpis: [{ t: "OC abiertas", v: "64", s: "S/ 1.8 M", e: "ok" }, { t: "OC atrasadas", v: "9", s: "14% del total", e: "alerta" }, { t: "Fill rate proveedores", v: "93.10%", s: "unidades recibidas / pedidas", e: "alerta" },
      { t: "Lead time promedio", v: "12.4 días", s: "nacional 6 · import. 48", e: "ok" }],
    barras: { titulo: "Fill rate por proveedor (%)", pct: true, datos: [["Proveedor A", 99.2], ["Proveedor B", 96.5], ["Proveedor C", 91.8], ["Proveedor D", 84.3], ["Proveedor E", 72.0]] },
    tabla: { titulo: "Órdenes de compra", cols: ["OC", "Proveedor", "Emitida", "Prometida", "Avance", "Estado"], estadoCol: 5, filas: [
      ["4500123", "Proveedor D", "10/11", "30/11", "0%", "Crítico"], ["4500131", "Proveedor A", "18/11", "09/12", "100%", "Atendido"], ["4500140", "Proveedor C (import.)", "02/10", "20/12", "En tránsito", "En curso"], ["4500152", "Proveedor B", "01/12", "12/12", "60%", "En curso"]] },
    traza: { titulo: "Trazabilidad OC 4500140", pasos: [
      { t: "Requerimiento aprobado", f: "28/09", d: "Planificación · 12,000 und", ok: true }, { t: "OC emitida", f: "02/10", d: "Proveedor C · FOB Shanghái", ok: true },
      { t: "Embarque", f: "25/10", d: "BL COSU6643921", ok: true }, { t: "Arribo Callao", f: "06/12", d: "Canal naranja", ok: true }, { t: "Recepción en CD", f: "—", d: "Cita de muelle 12/12", ok: null }] },
    datos: ["Órdenes de compra (ERP o Excel)", "Maestro de proveedores", "Recepciones (ya cargadas: ASN)"],
    beneficios: ["Ver qué llega y cuándo", "Ranking de proveedores para negociar", "Menos urgencias y fletes aéreos"] },
  comex: {
    titulo: "Embarques y aduanas", etapa: "Comercio exterior",
    problema: "Seguir cada importación desde la fábrica hasta el almacén: documentos, aduanas, días libres y costos.",
    kpis: [{ t: "Embarques activos", v: "6", s: "4 marítimos · 2 aéreos", e: "ok" }, { t: "ETA atrasada", v: "2", s: "> 3 días vs plan", e: "alerta" }, { t: "Canal rojo (mes)", v: "1 de 9", s: "11%", e: "ok" },
      { t: "Sobrestadía en riesgo", v: "US$ 1,450", s: "2 contenedores", e: "mal" }, { t: "Tiempo puerto → CD", v: "4.8 días", s: "meta 4", e: "alerta" }],
    barras: { titulo: "Días promedio por etapa", datos: [["Producción", 21], ["Tránsito marítimo", 32], ["Aduana / levante", 3.2], ["Retiro y transporte", 1.6]] },
    tabla: { titulo: "Embarques", cols: ["Embarque", "Proveedor", "Incoterm", "Modo", "ETA Callao", "Canal", "Estado"], estadoCol: 6, filas: [
      ["IMP-2026-041", "Proveedor C (China)", "FOB", "Marítimo 40HC", "06/12", "Naranja", "En curso"], ["IMP-2026-042", "Proveedor F (México)", "CIF", "Marítimo 20", "15/12", "—", "En curso"],
      ["IMP-2026-043", "Proveedor G (EE.UU.)", "EXW", "Aéreo", "09/12", "Verde", "Atendido"], ["IMP-2026-039", "Proveedor C (China)", "FOB", "Marítimo 40HC", "28/11", "Rojo", "Crítico"]] },
    traza: { titulo: "Trazabilidad IMP-2026-041", pasos: [
      { t: "Proforma y OC", f: "02/10", d: "OC 4500140 · US$ 48,200", ok: true }, { t: "Booking y salida (ETD)", f: "25/10", d: "Shanghái · BL COSU6643921", ok: true },
      { t: "Arribo (ETA)", f: "06/12", d: "Callao · 2 días de atraso", ok: true }, { t: "DAM numerada", f: "07/12", d: "Canal naranja · revisión documentaria", ok: true },
      { t: "Levante", f: "—", d: "Pendiente · 2 días libres restantes", ok: null }, { t: "Ingreso a CD", f: "—", d: "Cita de muelle por programar", ok: null }] },
    datos: ["Embarques: proveedor, incoterm, BL/AWB, ETD/ETA", "Documentos: factura, packing list, certificado de origen", "DAM, canal y fecha de levante (agente de aduana)", "Días libres del contenedor (naviera)"],
    beneficios: ["Evitar sobrestadías y almacenajes", "Saber qué llega y cuándo para planificar recepción", "Expediente digital por embarque"] },
  "landed-cost": {
    titulo: "Costeo de importación (landed cost)", etapa: "Comercio exterior",
    problema: "Calcular el costo real puesto en almacén de cada SKU importado: no solo el precio FOB.",
    kpis: [{ t: "Factor de importación", v: "1.38", s: "costo final / FOB", e: "ok" }, { t: "Costo extra vs FOB", v: "+38%", s: "flete, seguro, tributos, gastos", e: "alerta" }, { t: "Tipo de cambio", v: "S/ 3.74", s: "del día de la DAM", e: "ok" }],
    barras: { titulo: "Composición del costo · IMP-2026-041 (US$)", datos: [["FOB", 48200], ["Flete", 3900], ["Seguro", 310], ["Ad valorem", 2833], ["Agente y gastos", 1250], ["Almacén portuario", 640], ["Transporte a CD", 420]] },
    tabla: { titulo: "Costo unitario por SKU", cols: ["SKU", "Descripción", "FOB unit. US$", "Landed unit. US$", "Landed unit. S/", "Factor"], filas: [
      ["IMP-A01", "Producto importado A", 2.10, 2.91, 10.88, 1.39], ["IMP-A02", "Producto importado B", 4.75, 6.50, 24.31, 1.37], ["IMP-A03", "Producto importado C", 0.85, 1.19, 4.45, 1.40]] },
    datos: ["Factura comercial por SKU", "Flete, seguro y gastos (agente, puerto, transporte)", "Tributos de la DAM", "Tipo de cambio"],
    beneficios: ["Margen real por producto", "Costo correcto para valorizar bolsa, merma y VAS", "Comparar proveedores y orígenes"] },
  fefo: {
    titulo: "Vencimientos y lotes", etapa: "Almacén e inventario",
    problema: "Ver qué se vence, dónde está y si se está despachando primero lo que vence antes (FEFO).",
    kpis: [{ t: "Vence en 30 días", v: "S/ 48,300", s: "1,240 und · 31 SKU", e: "mal" }, { t: "Vence en 31–90 días", v: "S/ 126,900", s: "88 SKU", e: "alerta" }, { t: "Cumplimiento FEFO", v: "96.80%", s: "picking del lote correcto", e: "ok" },
      { t: "Lotes en cuarentena", v: "4", s: "calidad / recall", e: "alerta" }],
    barras: { titulo: "Valor por vencer por tramo (S/)", soles: true, datos: [["0–30 días", 48300], ["31–60 días", 71200], ["61–90 días", 55700], ["91–180 días", 210400]] },
    tabla: { titulo: "Lotes próximos a vencer", cols: ["SKU", "Lote", "Vence", "Ubicación", "Und", "Estado"], estadoCol: 5, filas: [
      ["143662", "L2401", "02/01/2027", "DA-03-12-40-01", 1240, "Crítico"], ["829980", "L2398", "20/01/2027", "EA-05-35-40-01", 425, "En curso"], ["101070", "L2412", "15/02/2027", "EST1-15-07-20-01", 810, "Atendido"]] },
    datos: ["Stock por lote y fecha de vencimiento (WMS)", "Picking con lote (ya llega en el export de reabasto)"],
    beneficios: ["Menos merma por vencimiento", "Recall en minutos: dónde está y a quién se envió el lote", "Cumplimiento BPA/BPD"] },
  personal: {
    titulo: "Personal y asistencia", etapa: "Operación interna",
    problema: "Asistencia, turnos y productividad por persona en un solo lugar (marcaciones de la tablet + picking, reabasto, VAS).",
    kpis: [{ t: "Asistencia hoy", v: "92.40%", s: "146 de 158", e: "ok" }, { t: "Tardanzas", v: "11", s: "turno mañana", e: "alerta" }, { t: "Horas extra (semana)", v: "184 h", s: "+12% vs semana pasada", e: "alerta" },
      { t: "Líneas por hora (picking)", v: "118", s: "meta 120", e: "alerta" }],
    barras: { titulo: "Asistencia por área (%)", pct: true, datos: [["Picking", 94.1], ["Reabasto", 91.0], ["Recepción", 96.5], ["Despacho", 88.7], ["Inventario", 100]] },
    tabla: { titulo: "Ficha por colaborador (semana)", cols: ["Colaborador", "Área", "Días", "Tardanzas", "Productividad", "Errores", "Estado"], estadoCol: 6, filas: [
      ["Colaborador 1", "Picking", "6/6", 0, "132 lín/h", 1, "Atendido"], ["Colaborador 2", "Reabasto", "5/6", 2, "41 reab/turno", 4, "En curso"], ["Colaborador 3", "Picking", "4/6", 1, "96 lín/h", 7, "Crítico"]] },
    datos: ["Marcaciones de asistencia (Apps Script de la tablet)", "Turnos y horarios", "Productividad y errores (ya en OpsPulse)"],
    beneficios: ["Dimensionar personal por turno", "Reconocer o capacitar con datos", "Horas extra controladas"] },
  otif: {
    titulo: "OTIF y transporte", etapa: "Distribución",
    problema: "Medir si cada pedido llegó completo y a tiempo, y controlar transportistas, rutas y prueba de entrega.",
    kpis: [{ t: "OTIF", v: "94.20%", s: "meta 97%", e: "alerta" }, { t: "A tiempo", v: "97.10%", s: "On time", e: "ok" }, { t: "Completo", v: "96.90%", s: "In full", e: "ok" },
      { t: "Sin prueba de entrega", v: "23", s: "guías sin POD", e: "alerta" }, { t: "Costo por bulto", v: "S/ 3.42", s: "-4% vs mes pasado", e: "ok" }],
    barras: { titulo: "OTIF por ruta (%)", pct: true, datos: [["Lima Centro", 98.2], ["Lima Sur", 96.4], ["Lima Norte", 92.1], ["Provincia Norte", 89.5], ["Provincia Sur", 87.8]] },
    tabla: { titulo: "Viajes del día", cols: ["Viaje", "Transportista", "Ruta", "Locales", "Salida", "Entregados", "Estado"], estadoCol: 6, filas: [
      ["V-1204", "Transportes A", "Lima Norte", 12, "06:40", "9/12", "En curso"], ["V-1205", "Transportes B", "Lima Sur", 9, "06:55", "9/9", "Atendido"], ["V-1206", "Transportes A", "Provincia Norte", 4, "21:30 (ayer)", "1/4", "Crítico"]] },
    traza: { titulo: "Trazabilidad pedido P150144383588", pasos: [
      { t: "Pedido recibido", f: "28/11 08:10", d: "Local MFA 120 · 42 líneas", ok: true }, { t: "Picking completo", f: "28/11 15:04", d: "3 bansas · Cluster 01", ok: true },
      { t: "Carga en camión", f: "28/11 19:30", d: "Viaje V-1180", ok: true }, { t: "Entrega", f: "29/11 07:52", d: "POD con foto y firma", ok: true }, { t: "Conformidad", f: "29/11", d: "41/42 líneas (1 shortpick)", ok: false }] },
    datos: ["Pedidos y fecha comprometida", "Despachos por viaje (ya: data picking)", "Entregas / POD del transportista"],
    beneficios: ["OTIF real por cliente y ruta", "Pagar fletes con evidencia", "Detectar dónde se pierde el pedido"] },
  devoluciones: {
    titulo: "Devoluciones y canjes", etapa: "Logística inversa",
    problema: "Controlar lo que regresa: motivo, tiempo para reubicar o mermar, y valor recuperado.",
    kpis: [{ t: "Devoluciones (mes)", v: "S/ 86,400", s: "1,310 líneas", e: "alerta" }, { t: "Recuperado a stock", v: "71.00%", s: "del valor devuelto", e: "ok" }, { t: "A merma", v: "S/ 18,200", s: "21%", e: "mal" },
      { t: "Días para reubicar", v: "3.6", s: "meta 2", e: "alerta" }],
    barras: { titulo: "Devoluciones por motivo (S/)", soles: true, datos: [["Producto dañado", 31200], ["Error de despacho", 22800], ["Vencido / por vencer", 14100], ["Rechazo cliente", 11300], ["Canje", 7000]] },
    tabla: { titulo: "Devoluciones pendientes de cierre", cols: ["Guía", "Local", "Motivo", "Und", "Días", "Estado"], estadoCol: 5, filas: [
      ["DV-3321", "MFA 121", "Error de despacho", 48, 5, "Crítico"], ["DV-3330", "MFA 087", "Producto dañado", 12, 2, "En curso"], ["DV-3334", "MFA 120", "Canje", 6, 1, "Atendido"]] },
    datos: ["Guías de devolución", "Movimientos a ubicaciones RCANJES / RMERMA / DROP-DEVOLUCIÓN (ya en la bolsa)"],
    beneficios: ["Recuperar más valor", "Detectar errores de despacho por origen", "Bajar las ubicaciones «sin área» del ERU"] },
  "lectura-ia": {
    titulo: "Carga inteligente de documentos (IA)", etapa: "Control y finanzas",
    problema: "Sube la guía, factura o packing list en PDF o foto y la app extrae los datos sola: el asistente logístico valida firma y sello, revisa y confirma. Cero digitación.",
    kpis: [{ t: "Documentos leídos (mes)", v: "1,284", s: "guías, facturas, packing lists", e: "ok" }, { t: "Campos sin corregir", v: "97.60%", s: "extraídos y confirmados tal cual", e: "ok" },
      { t: "Tiempo por documento", v: "40 s", s: "antes ~6 min digitando", e: "ok" }, { t: "Horas ahorradas (mes)", v: "120 h", s: "≈ 1 digitador", e: "ok" }, { t: "Pendientes de validar", v: "14", s: "esperan al asistente", e: "alerta" }],
    barras: { titulo: "Documentos por tipo (mes)", datos: [["Guía de remisión", 712], ["Factura", 388], ["Packing list", 96], ["Guía de devolución", 58], ["BL / DAM", 30]] },
    tabla: { titulo: "Ejemplo · guía de remisión EG07-004581 leída del PDF", cols: ["Campo", "Valor extraído", "Cruce con OpsPulse", "Estado"], estadoCol: 3, filas: [
      ["Emisor / RUC", "Proveedor A · 20XXXXXXXXX", "Proveedor del maestro", "Atendido"], ["Fecha de traslado", "05/12/2026", "—", "Atendido"],
      ["OC relacionada", "4500152", "OC abierta en Compras", "Atendido"], ["Ítem 1 · 829980 · H&S SH 3ACT 375ML", "240 und · lote L2398", "ASN: 240 und", "Atendido"],
      ["Ítem 2 · 143662 · SENSIBIO H2O 250ML", "118 und", "ASN: 120 und (−2)", "En curso"], ["Firma y sello del transportista", "Detectados en la página 1", "Validar visualmente", "En curso"]] },
    traza: { titulo: "Flujo de un documento", pasos: [
      { t: "Se sube el PDF o foto", f: "08:12", d: "Recepción · celular o correo", ok: true }, { t: "Lectura con IA", f: "08:12", d: "Cabecera e ítems en segundos", ok: true },
      { t: "Cruce automático", f: "08:12", d: "Maestro, OC y ASN · 1 diferencia", ok: true }, { t: "Validación del asistente", f: "—", d: "Firma, sello y campos en amarillo", ok: null },
      { t: "Confirmado y guardado", f: "—", d: "Recepción + documento original enlazado", ok: null }] },
    datos: ["Documentos en PDF, foto o XML electrónico SUNAT (guía, factura)", "Maestro de productos y proveedores", "OC y ASN para el cruce"],
    beneficios: ["Cero digitación: solo revisar y confirmar", "Diferencias detectadas antes de cargar", "Documento original siempre a un clic (trazabilidad)", "El XML de SUNAT se lee exacto y sin costo"] },
  flota: {
    titulo: "Gestión de flota", etapa: "Distribución",
    problema: "Vehículos, choferes, documentos, mantenimiento y combustible en un solo lugar, con alertas antes de que algo venza o falle.",
    kpis: [{ t: "Vehículos operativos", v: "22 / 25", s: "2 en taller · 1 sin SOAT", e: "alerta" }, { t: "Documentos por vencer", v: "5", s: "próximos 30 días", e: "alerta" },
      { t: "Rendimiento promedio", v: "28.4 km/gal", s: "meta 30", e: "alerta" }, { t: "Costo por km", v: "S/ 2.18", s: "-3% vs mes pasado", e: "ok" }, { t: "Checklists de salida hoy", v: "19 / 22", s: "3 sin registrar", e: "alerta" }],
    barras: { titulo: "Costo mensual por vehículo (S/)", soles: true, datos: [["ABC-123 · Furgón 4T", 8420], ["DEF-456 · Furgón 4T", 7980], ["GHI-789 · Camión 8T", 12350], ["JKL-012 · Furgón 2T", 5210], ["MNO-345 · Camión 8T", 11870]] },
    tabla: { titulo: "Documentos y mantenimientos", cols: ["Vehículo", "Chofer", "Concepto", "Vence / toca", "Días", "Estado"], estadoCol: 5, filas: [
      ["GHI-789", "Chofer 3", "SOAT", "08/12/2026", "-3", "Crítico"], ["ABC-123", "Chofer 1", "Revisión técnica", "28/12/2026", "17", "En curso"],
      ["MNO-345", "Chofer 5", "Mantenimiento 50,000 km", "a 1,200 km", "—", "En curso"], ["DEF-456", "Chofer 2", "Licencia A-IIb", "15/03/2027", "94", "Atendido"]] },
    traza: { titulo: "Viaje V-1206 · camión GHI-789", pasos: [
      { t: "Checklist de salida", f: "05:40", d: "Llantas, luces, extintor · 4 fotos", ok: true }, { t: "Carga", f: "06:10", d: "312 bultos · 4 locales · 6.8 t", ok: true },
      { t: "En ruta", f: "06:55", d: "GPS · 142 km planificados", ok: true }, { t: "Entregas", f: "—", d: "1 de 4 con prueba de entrega", ok: null }, { t: "Retorno y combustible", f: "—", d: "Registro de galones y km", ok: null }] },
    datos: ["Maestro de vehículos y choferes", "Fechas de SOAT, revisión técnica, licencias, MTC", "Mantenimientos y consumos de combustible", "Viajes (ya: despachos por viaje)"],
    beneficios: ["Ningún vehículo sale con documentos vencidos", "Mantenimiento a tiempo, menos paradas", "Costo real por km, viaje y cliente"] },
  portal: {
    titulo: "Portal del cliente", etapa: "Control y finanzas",
    problema: "Cada cliente entra con su usuario y ve solo lo suyo: inventario, pedidos, indicadores y reportes, con su logo. Sin pedir reportes por correo.",
    kpis: [{ t: "Inventario del cliente", v: "S/ 4.82 M", s: "12,480 SKU · 8,138 paletas", e: "ok" }, { t: "Pedidos hoy", v: "1,284", s: "79.4% despachado", e: "ok" },
      { t: "OTIF del mes", v: "96.10%", s: "meta 97%", e: "alerta" }, { t: "Exactitud de inventario", v: "99.30%", s: "ERU reserva", e: "ok" }, { t: "Tickets abiertos", v: "3", s: "1 vence hoy", e: "alerta" }],
    linea: { titulo: "Indicadores del servicio (%)", series: ["OTIF", "Exactitud inventario", "Pedidos a tiempo"], datos: sem.map((x, i) => ({ x, OTIF: [95.2, 96.0, 96.4, 95.8, 96.3, 96.1][i], "Exactitud inventario": [99.1, 99.2, 99.4, 99.3, 99.3, 99.3][i], "Pedidos a tiempo": [97.0, 97.6, 98.1, 97.4, 97.9, 98.0][i] })) },
    tabla: { titulo: "Tickets del cliente", cols: ["Ticket", "Tema", "Abierto", "Responsable", "SLA", "Estado"], estadoCol: 5, filas: [
      ["TK-1042", "Faltante en pedido P1501", "09/12", "Despacho", "Vence hoy", "Crítico"], ["TK-1038", "Reporte de vencimientos", "08/12", "Inventario", "1 día", "En curso"], ["TK-1031", "Ajuste de stock SKU 829980", "05/12", "Control inventario", "Cerrado", "Atendido"]] },
    datos: ["Usuarios del cliente (ya: Configuración → Clientes)", "Los indicadores que ya calcula OpsPulse", "Logo y colores del cliente"],
    beneficios: ["Transparencia total: el cliente ve su operación en vivo", "Menos correos y reportes manuales", "Reporte semanal automático por correo"] },
  movil: {
    titulo: "App móvil de operación", etapa: "Operación interna",
    problema: "El personal registra todo desde el celular: recepción con foto de guía, conteos, incidencias, 5S, checklist de flota y prueba de entrega con firma. Funciona sin señal.",
    kpis: [{ t: "Registros hoy", v: "642", s: "desde 38 celulares", e: "ok" }, { t: "Sin conexión (pendientes)", v: "12", s: "se suben al volver la señal", e: "alerta" },
      { t: "Tiempo por registro", v: "35 s", s: "antes ~3 min en papel", e: "ok" }, { t: "Fotos adjuntas", v: "1,108", s: "evidencia por registro", e: "ok" }],
    barras: { titulo: "Registros por tipo (hoy)", datos: [["Conteos", 214], ["Recepción", 96], ["Incidencias", 41], ["5S", 18], ["Checklist flota", 22], ["Prueba de entrega", 251]] },
    tabla: { titulo: "Últimos registros", cols: ["Hora", "Usuario", "Tipo", "Detalle", "Estado"], estadoCol: 4, filas: [
      ["08:42", "Auditor 2", "Conteo", "DA-04-12-30-01 · 240 und", "Atendido"], ["08:40", "Chofer 3", "Prueba de entrega", "Local MFA 120 · firma + foto", "Atendido"], ["08:37", "Recepción 1", "Guía de remisión", "EG07-004581 · sin señal", "En curso"]] },
    datos: ["Usuarios y permisos (ya en OpsPulse)", "Celulares Android o iPhone del personal"],
    beneficios: ["Cero papel y cero digitación posterior", "Evidencia con foto, hora y usuario", "Trabaja en zonas sin cobertura"] },
  alertas: {
    titulo: "Alertas inteligentes", etapa: "Torre de control",
    problema: "La app avisa al responsable por WhatsApp o correo cuando algo se sale de rango, antes de que sea un problema.",
    kpis: [{ t: "Alertas enviadas (semana)", v: "148", s: "WhatsApp 92 · correo 56", e: "ok" }, { t: "Atendidas a tiempo", v: "91.20%", s: "dentro del SLA", e: "ok" }, { t: "Reglas activas", v: "24", s: "por cliente y área", e: "ok" }],
    barras: { titulo: "Alertas por tipo (semana)", datos: [["Bolsa cerca de tolerancia", 6], ["ERU bajo meta", 21], ["Pedido en riesgo", 38], ["Documento de flota por vencer", 12], ["Contenedor por vencer días libres", 4], ["Lote por vencer", 67]] },
    tabla: { titulo: "Reglas configuradas", cols: ["Regla", "Condición", "Avisa a", "Canal", "Estado"], estadoCol: 4, filas: [
      ["Bolsa del trimestre", "uso de tolerancia ≥ 80%", "Jefe de inventario", "WhatsApp", "Atendido"], ["ERU diario por área", "< 95%", "Supervisor del área", "Correo", "Atendido"],
      ["Cierre de picking", "cierre estimado > 22:00", "Supervisor de turno", "WhatsApp", "En curso"], ["SOAT / revisión técnica", "vence en ≤ 15 días", "Jefe de flota", "WhatsApp", "Atendido"]] },
    datos: ["Indicadores de OpsPulse", "Teléfono o correo de cada responsable"],
    beneficios: ["Reaccionar a tiempo, no al final del mes", "Cada alerta llega a quien debe actuar", "Historial de cuánto tardó cada respuesta"] },
  trazabilidad: {
    titulo: "Trazabilidad de punta a punta", etapa: "Torre de control",
    problema: "Buscas un SKU, lote, LPN, OC o guía y ves todo su recorrido por la cadena, con cada documento adjunto.",
    kpis: [{ t: "Eventos registrados (mes)", v: "1.9 M", s: "recepción → entrega", e: "ok" }, { t: "Recall simulado", v: "4 min", s: "lote ubicado y clientes notificados", e: "ok" }, { t: "Documentos enlazados", v: "12,410", s: "guías, facturas, BL, POD", e: "ok" }],
    tabla: { titulo: "Búsqueda: lote L2401 · SENSIBIO H2O 250ML", cols: ["Fecha", "Evento", "Dónde", "Cantidad", "Documento", "Estado"], estadoCol: 5, filas: [
      ["02/10", "OC emitida", "Compras", "12,000 und", "OC 4500140", "Atendido"], ["06/12", "Arribo y levante", "Callao", "12,000 und", "DAM · BL COSU6643921", "Atendido"],
      ["12/12", "Recepción", "CD11 · muelle 3", "11,998 und (−2)", "Guía EG07-004581", "En curso"], ["13/12", "Ubicación", "DA-03-12-40-01", "1,240 und", "LPN LPB1000447…", "Atendido"], ["15/12", "Despacho", "Local MFA 120", "48 und", "POD firmada", "Atendido"]] },
    traza: { titulo: "Recorrido del lote L2401", pasos: [
      { t: "Compra", f: "02/10", d: "OC 4500140", ok: true }, { t: "Importación", f: "06/12", d: "Callao · canal naranja", ok: true }, { t: "Recepción", f: "12/12", d: "−2 und vs guía", ok: false },
      { t: "Almacén", f: "13/12", d: "3 posiciones en DA", ok: true }, { t: "Despacho", f: "15/12", d: "18 locales", ok: true }, { t: "Entrega", f: "16/12", d: "POD con foto", ok: true }] },
    datos: ["Movimientos que ya registra OpsPulse (recepción, ubicación, picking, despacho)", "Documentos de compras, comercio exterior y entregas"],
    beneficios: ["Responder a un reclamo en minutos", "Recall rápido por lote", "Auditorías con evidencia a un clic"] },
  calidad: {
    titulo: "Calidad y BPA / BPD", etapa: "Control y finanzas",
    problema: "Checklists de Buenas Prácticas de Almacenamiento y Distribución, auditorías internas, no conformidades y planes de acción. Clave para clientes farma y salud.",
    kpis: [{ t: "Cumplimiento BPA", v: "94.50%", s: "última auditoría interna", e: "alerta" }, { t: "No conformidades abiertas", v: "7", s: "2 críticas", e: "mal" }, { t: "Temperatura cámara fría", v: "2.1–7.6 °C", s: "dentro de rango 2–8 °C", e: "ok" }, { t: "Capacitaciones al día", v: "88%", s: "del personal", e: "alerta" }],
    barras: { titulo: "Cumplimiento por capítulo BPA (%)", pct: true, datos: [["Recepción", 97], ["Almacenamiento", 92], ["Cadena de frío", 99], ["Despacho", 95], ["Documentación", 89]] },
    tabla: { titulo: "No conformidades", cols: ["Código", "Hallazgo", "Área", "Plazo", "Estado"], estadoCol: 4, filas: [
      ["NC-031", "Registro de temperatura incompleto (turno noche)", "Cámara fría", "13/12", "Crítico"], ["NC-029", "Producto en piso fuera de pallet", "Recepción", "18/12", "En curso"], ["NC-024", "Rotulado de cuarentena ausente", "Almacén", "05/12", "Atendido"]] },
    datos: ["Checklist BPA/BPD del cliente o normativa DIGEMID", "Registros de temperatura", "Capacitaciones del personal"],
    beneficios: ["Llegar preparado a inspecciones", "Planes de acción con responsable y fecha", "Evidencia para certificaciones"] },
  integraciones: {
    titulo: "Integraciones", etapa: "Control y finanzas",
    problema: "OpsPulse se conecta con los sistemas del cliente y de terceros para que los datos lleguen solos, sin subir archivos.",
    kpis: [{ t: "Conectores activos", v: "6", s: "WMS, ERP, SUNAT, correo", e: "ok" }, { t: "Cargas automáticas hoy", v: "38", s: "0 con error", e: "ok" }, { t: "Última sincronización", v: "hace 4 min", s: "DATA PICKING por correo", e: "ok" }],
    tabla: { titulo: "Conectores", cols: ["Sistema", "Qué trae", "Frecuencia", "Último", "Estado"], estadoCol: 4, filas: [
      ["WMS (correo programado)", "Data picking", "Cada hora", "11/12 08:02", "Atendido"], ["WMS (archivo)", "ERU, stock de reserva, reabasto", "Diario", "11/12 07:30", "Atendido"],
      ["SUNAT", "RUC, guías y facturas electrónicas (XML)", "En línea", "11/12 08:10", "Atendido"], ["ERP del cliente (SAP / Oracle)", "Órdenes de compra y pedidos", "Cada 15 min", "—", "En curso"], ["Naviera / agente de aduana", "ETA, BL, DAM, levante", "Diario", "—", "En curso"]] },
    datos: ["Accesos o exportes programados de los sistemas del cliente"],
    beneficios: ["Datos al día sin trabajo manual", "Menos errores de carga", "Se adapta al WMS/ERP que tenga cada cliente"] },
  facturacion: {
    titulo: "Facturación 3PL", etapa: "Control y finanzas",
    problema: "Calcular lo que se cobra a cada cliente por almacenaje, movimientos y servicios, con su respaldo.",
    kpis: [{ t: "A facturar (mes)", v: "S/ 412,800", s: "CD11", e: "ok" }, { t: "Almacenaje", v: "S/ 238,000", s: "posiciones ocupadas × tarifa", e: "ok" }, { t: "Movimientos", v: "S/ 129,400", s: "líneas, bultos, recepciones", e: "ok" },
      { t: "Servicios VAS", v: "S/ 45,400", s: "etiquetado, kits", e: "ok" }],
    barras: { titulo: "Facturación por concepto (S/)", soles: true, datos: [["Almacenaje", 238000], ["Picking (líneas)", 71200], ["Recepción", 33600], ["Despacho", 24600], ["VAS", 45400]] },
    tabla: { titulo: "Detalle por concepto", cols: ["Concepto", "Unidad", "Cantidad", "Tarifa", "Importe"], filas: [
      ["Almacenaje paleta", "posición/día", "8,885 × 30", "S/ 0.89", "S/ 238,000"], ["Picking", "línea", "1,780,000", "S/ 0.04", "S/ 71,200"], ["Recepción", "paleta", "4,200", "S/ 8.00", "S/ 33,600"]] },
    datos: ["Tarifario por cliente", "Ocupación (UCA), líneas de picking, recepciones y despachos (ya en OpsPulse)"],
    beneficios: ["Facturar con evidencia", "Rentabilidad por cliente", "Cero servicios sin cobrar"] },
};
