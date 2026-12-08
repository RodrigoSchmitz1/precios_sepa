import { useEffect } from "react";
import { useLista } from "../contexto/lista";
import { useSincronizar } from "../contexto/useSincronizar";

const SEGUNDOS_DEL_AVISO = 6;

/*
  Lo que cambio otro en la lista del hogar (openspec lista-compartida-en-vivo).
  Se va solo, se puede cerrar y no roba el foco. Va arriba de la barra del
  celular; si esta "Deshacer", arriba de ese.
*/
function AvisoDelHogar() {
  const { avisoLista, cerrarAvisoLista } = useSincronizar();
  const { deshacer } = useLista();

  useEffect(() => {
    if (!avisoLista) return;
    const espera = setTimeout(cerrarAvisoLista, SEGUNDOS_DEL_AVISO * 1000);
    return () => clearTimeout(espera);
  }, [avisoLista, cerrarAvisoLista]);

  // La region esta siempre: los lectores de pantalla anuncian lo que le entra.
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-x-3 sm:left-auto sm:right-6 sm:w-96 z-[1400] ${
        deshacer ? "bottom-[calc(160px+env(safe-area-inset-bottom))] sm:bottom-24" : "bottom-[calc(84px+env(safe-area-inset-bottom))] sm:bottom-6"
      }`}
    >
      {avisoLista && (
        <div className="rounded-2xl bg-tinta text-white px-4 py-2 flex items-center justify-between gap-3 shadow-flotante">
          <span className="text-sm min-w-0 break-words">{avisoLista.texto}</span>
          <button type="button" onClick={cerrarAvisoLista} className="shrink-0 text-sm font-bold underline underline-offset-2 min-h-11 px-1">
            Cerrar
          </button>
        </div>
      )}
    </div>
  );
}

export default AvisoDelHogar;
