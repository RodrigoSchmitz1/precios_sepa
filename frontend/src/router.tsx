import { Navigate, createBrowserRouter } from "react-router";
import AMiCompra from "./components/AMiCompra";
import Layout from "./components/Layout";
import PromosPage from "./pages/PromosPage";
import PromosRubroPage from "./pages/PromosRubroPage";
import PromosSuperPage from "./pages/PromosSuperPage";
import MismoProductoPage from "./pages/MismoProductoPage";
import ListaPage from "./pages/ListaPage";
import GastosPage from "./pages/GastosPage";
import NoEncontradaPage from "./pages/NoEncontradaPage";
import ErrorDeSeccion from "./pages/ErrorDeSeccion";
// Lo del menu Mas se descarga recien al abrirlo (pages/diferidas.tsx).
import { ComidasPage, ComoSeCalculaPage, EspecialPage, FrutasYVerdurasPage, InflacionPage, NutricionPage, PrivacidadPage, QuienGanaPage, TarjetaPage, TuMesPage, UnirsePage } from "./pages/diferidas";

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
          // Nutricion por peso (openspec nutricion-por-peso).
          { path: "nutricion", element: <NutricionPage /> },
          // Mis comidas (openspec registro-de-comidas).
          { path: "comidas", element: <ComidasPage /> },
          // Frutas y verduras (openspec frutas-y-verduras).
          { path: "frutas-y-verduras", element: <FrutasYVerdurasPage /> },
          { path: "lista", element: <ListaPage /> },
          { path: "gastos", element: <GastosPage /> },
          // La invitacion a un hogar (openspec gastos-compartidos): el codigo va en el fragmento (#c=).
          { path: "tarjeta", element: <TarjetaPage /> },
          { path: "especial/:id", element: <EspecialPage /> },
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
