import { TabsSeccion } from "@/components/TabsSeccion";
export default function L({ children }: { children: React.ReactNode }) {
  return (<><TabsSeccion base="/inventario/uca" primera="UCA por ubicación (WMS)" segunda="UCA por pasillo" ruta="pasillos" extra={[{ ruta: "evolutivo", label: "Evolutivo" }]} /> {children}</>);
}
