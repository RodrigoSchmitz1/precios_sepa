import { lazy } from "react";

/* La pantalla de Ofertas se descarga al abrirla, para no sumarle peso a Inicio. */
export default lazy(() => import("./OfertasCelular"));
