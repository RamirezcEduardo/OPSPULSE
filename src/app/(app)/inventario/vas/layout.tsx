import { TabsSeccion } from "@/components/TabsSeccion";
export default function L({ children }: { children: React.ReactNode }) {
  return (<><TabsSeccion base="/inventario/vas" primera="Eficiencia de auditoría" segunda="Incidencias" ruta="incidencias" /> {children}</>);
}
