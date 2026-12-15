import { Navigate, useLocation } from "react-router";

/*
  Las direcciones viejas de la comida (openspec seccion-fitness): /comidas,
  /nutricion y /frutas-y-verduras llevan a la pestaña de Fitness que las
  reemplaza. Lo que traian en la direccion (?alimento=, ?n=) se conserva.
*/

type Destino = "comidas" | "nutricion" | "frutas-y-verduras";

export default function RedirigirAFitness({ desde }: { desde: Destino }) {
  const { search } = useLocation();
  const viejos = new URLSearchParams(search);
  if (desde === "comidas") return <Navigate to={`/fitness${search}`} replace />;
  const nuevos = new URLSearchParams();
  if (desde === "frutas-y-verduras") nuevos.set("filtro", "frutas");
  else if (viejos.get("n") === "fibra") nuevos.set("filtro", "fibra");
  // Lo viejo de calorias (?n=kcal) ya no existe: abre Proteina barata.
  for (const campo of ["categoria"]) {
    const valor = viejos.get(campo);
    if (valor && desde === "nutricion") nuevos.set(campo, valor);
  }
  const consulta = nuevos.toString();
  return <Navigate to={`/fitness/alimentos${consulta ? `?${consulta}` : ""}`} replace />;
}
