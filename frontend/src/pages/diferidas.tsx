import { lazy } from "react";

/*
  Lo que esta en el menu Mas se descarga recien al abrirlo (openspec
  app-para-el-usuario): la primera carga no paga por secciones que la mayoria
  no abre. El Suspense que muestra la espera esta en el Layout. Viven en un
  archivo aparte porque router.tsx exporta el router, no componentes.
*/
export const QuienGanaPage = lazy(() => import("./QuienGanaPage"));
export const InflacionPage = lazy(() => import("./InflacionPage"));
export const ComoSeCalculaPage = lazy(() => import("./ComoSeCalculaPage"));
export const PrivacidadPage = lazy(() => import("./PrivacidadPage"));
// Sumarse a un hogar con una invitacion (gastos-compartidos): pocas visitas, se descarga aparte.
export const UnirsePage = lazy(() => import("./UnirsePage"));
// Tarjeta de credito (tarjeta-de-credito): no es lo primero que se abre, se descarga aparte.
export const TarjetaPage = lazy(() => import("./TarjetaPage"));
// Un gasto especial abierto por link (gasto-especial): se descarga aparte.
export const EspecialPage = lazy(() => import("./EspecialPage"));
// Tu mes (socios-fundadores): se abre desde Mas o desde Mis gastos.
export const TuMesPage = lazy(() => import("./TuMesPage"));
// Precio y nutricion (nutricion-por-peso): se abre desde Mas.
export const NutricionPage = lazy(() => import("./NutricionPage"));
// Frutas y verduras (frutas-y-verduras): se abre desde Mas.
export const FrutasYVerdurasPage = lazy(() => import("./FrutasYVerdurasPage"));
// Mis comidas (registro-de-comidas): se abre desde Mas.
export const ComidasPage = lazy(() => import("./ComidasPage"));
