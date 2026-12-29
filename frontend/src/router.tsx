import { Navigate, createBrowserRouter } from "react-router";
import AMiCompra from "./components/AMiCompra";
import Layout from "./components/Layout";
import PromosPage from "./pages/PromosPage";
import PromosRubroPage from "./pages/PromosRubroPage";
import PromosSuperPage from "./pages/PromosSuperPage";
import ListaPage from "./pages/ListaPage";
import GastosPage from "./pages/GastosPage";
import NoEncontradaPage from "./pages/NoEncontradaPage";
import ErrorDeSeccion from "./pages/ErrorDeSeccion";
import RedirigirAFitness from "./components/RedirigirAFitness";
// Lo del menu Mas se descarga recien al abrirlo (pages/diferidas.tsx).
import { COMUNIDAD_DEMO, COMUNIDAD_VISIBLE } from "./utils/comunidad";
import { ComoSeCalculaPage, ComunidadDemo, ComunidadPage, EspecialNuevoPage, EspecialPage, FitnessPage, HogarPage, InflacionPage, MismoProductoPage, PrivacidadPage, QuienGanaPage, TarjetaPage, TuMesPage, UnirsePage } from "./pages/diferidas";

const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      {
        // Si una seccion no puede abrir, el error se muestra dentro del Layout (con el menu).
        errorElement: <ErrorDeSeccion />,
        children: [
          { index: true, element: <PromosPage /> },
          // Todo lo que el inicio del celular ya no muestra: ahorro, Hoy conviene y las promos.
          { path: "ofertas", element: <PromosPage completa /> },
          // La canasta basica se retiro el 2026-10-08 (ver Presentacion.tsx). Los
          // links viejos llevan a Mi compra, que arranca desde la misma canasta del INDEC.
          { path: "canasta", element: <AMiCompra /> },
          // Tu canasta se unio con Mi lista en Mi compra (openspec mi-compra).
          { path: "canasta-personalizada", element: <AMiCompra /> },
          // Las promos de una categoria (openspec promos-navegables-y-mes-en-gastos).
          { path: "promos/:rubro", element: <PromosRubroPage /> },
          // Todas las promos de un super (openspec promos-de-un-super).
          { path: "promos/super/:cadena", element: <PromosSuperPage /> },
          { path: "quien-gana", element: <QuienGanaPage /> },
          { path: "mismo-producto", element: <MismoProductoPage /> },
          // Fitness (openspec seccion-fitness): Hoy, Progreso y Alimentos son una sola pagina con tres
          // direcciones (fitness, fitness/progreso, fitness/alimentos). Las viejas redirigen.
          { path: "fitness/*", element: <FitnessPage /> },
          { path: "nutricion", element: <RedirigirAFitness desde="nutricion" /> },
          { path: "comidas", element: <RedirigirAFitness desde="comidas" /> },
          { path: "frutas-y-verduras", element: <RedirigirAFitness desde="frutas-y-verduras" /> },
          { path: "lista", element: <ListaPage /> },
          // Comunidad: las marcas reales, y aparte la demostracion con datos inventados (utils/comunidad).
          ...(COMUNIDAD_DEMO && ComunidadDemo ? [{ path: "comunidad/demo/*", element: <ComunidadDemo /> }] : []),
          ...(COMUNIDAD_VISIBLE ? [{ path: "comunidad/*", element: <ComunidadPage /> }] : []),
          { path: "gastos", element: <GastosPage /> },
          // La invitacion a un hogar (openspec gastos-compartidos): el codigo va en el fragmento (#c=).
          { path: "tarjeta", element: <TarjetaPage /> },
          // Antes que especial/:id (un id tiene 12 caracteres: no chocan).
          { path: "especial/nuevo", element: <EspecialNuevoPage /> },
          { path: "especial/:id", element: <EspecialPage /> },
          { path: "gastos/hogar", element: <HogarPage /> },
          { path: "gastos/unirse", element: <UnirsePage /> },
          // Tu mes (openspec socios-fundadores).
          { path: "mes", element: <TuMesPage /> },
          { path: "historial", element: <Navigate to="/mes" replace /> },
          { path: "inflacion", element: <InflacionPage /> },
          { path: "como-se-calcula", element: <ComoSeCalculaPage /> },
          { path: "privacidad", element: <PrivacidadPage /> },
          // Cualquier otra direccion: una pagina propia con el menu, no el error de React Router.
          { path: "*", element: <NoEncontradaPage /> },
        ],
      },
    ],
  },
]);

export default router;
