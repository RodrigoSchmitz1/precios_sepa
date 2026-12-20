import { useState } from "react";
import { esApp } from "../utils/plataforma";

/* La primera vez en la app (openspec app-nativa): lo guardado en el navegador no
   pasa solo, y conviene que se sepa antes de buscarlo. */
const CLAVE = "changuito.app.aviso.v1";

export default function AvisoDeLaApp() {
  const [visto, setVisto] = useState(() => !esApp() || localStorage.getItem(CLAVE) === "1");
  if (visto) return null;
  return (
    // mb-14: la banda de color de cada pagina sube 40 px (-mt-10) y lo tapaba.
    <div role="status" className="max-w-4xl mx-auto mb-14 tarjeta p-4 flex items-start gap-3">
      <p className="flex-1 text-sm text-tinta">
        Esta app empieza de cero: la lista y los gastos que guardaste en el navegador no aparecen acá.
      </p>
      <button
        type="button"
        onClick={() => {
          localStorage.setItem(CLAVE, "1");
          setVisto(true);
        }}
        className="shrink-0 rounded-xl border border-linea-fuerte text-sm font-bold text-tinta px-4 py-2 min-h-11"
      >
        Entendido
      </button>
    </div>
  );
}
