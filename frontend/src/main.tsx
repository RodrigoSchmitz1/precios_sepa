import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// De "react-router/dom": sin eso, navigate con flushSync no hace nada.
import { RouterProvider } from "react-router/dom";
import "./index.css";
import { prepararIconoDePrueba } from "./api/cuentas";
import router from "./router";
import { recargarSiFaltaUnaPieza } from "./utils/piezaVieja";
import { esApp } from "./utils/plataforma";

recargarSiFaltaUnaPieza();
prepararIconoDePrueba();
// Lo de la app de Android se descarga solo adentro de la app (openspec app-nativa).
if (esApp()) {
  void import("./utils/app/arrancar").then((m) => m.arrancarApp());
  // Solo en una compilacion para medir; la publicable no lo incluye.
  if (import.meta.env.VITE_MEDIR_OCR === "1") void import("./utils/app/medirTickets").then((m) => m.ponerBotonDeMedir());
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);
