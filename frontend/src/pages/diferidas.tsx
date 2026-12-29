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
export const ComunidadPage = lazy(() => import("./ComunidadPage"));
// La demostracion. La condicion va escrita aca: importada de otro modulo, la compilacion no la saca.
// eslint-disable-next-line react-refresh/only-export-components
export const ComunidadDemo = import.meta.env.DEV || import.meta.env.VITE_COMUNIDAD_DEMO === "1" ? lazy(() => import("../components/comunidad/demo/ComunidadDemo")) : null;
export const UnirsePage = lazy(() => import("./UnirsePage"));
// Tarjeta de credito (tarjeta-de-credito): no es lo primero que se abre, se descarga aparte.
export const TarjetaPage = lazy(() => import("./TarjetaPage"));
// Un gasto especial abierto por link (gasto-especial): se descarga aparte.
export const EspecialPage = lazy(() => import("./EspecialPage"));
export const EspecialNuevoPage = lazy(() => import("./EspecialNuevoPage"));
export const HogarPage = lazy(() => import("./HogarPage"));
// Tu mes (socios-fundadores): se abre desde Mas o desde Mis gastos.
export const TuMesPage = lazy(() => import("./TuMesPage"));
// Fitness (seccion-fitness): se abre desde Mas; cada pestaña se descarga aparte, adentro.
export const FitnessPage = lazy(() => import("./FitnessPage"));
// El detalle de un producto (detalle-de-producto): la portada no lo descarga.
export const MismoProductoPage = lazy(() => import("./MismoProductoPage"));
