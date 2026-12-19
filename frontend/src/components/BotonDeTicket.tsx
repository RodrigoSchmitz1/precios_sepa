import { Link } from "react-router";
import { useFotosActivas } from "../contexto/useFotosActivas";
import { RUTA_CARGAR_TICKET } from "../utils/secciones";

/* El ticket a un toque (openspec portada-del-ahorro). El boton dice y abre lo
   mismo que el central de la barra. La frase va completa aunque la lectura de
   fotos y los puntos todavia no anden: decision de Rodrigo, 19-12. */
function BotonDeTicket() {
  const fotos = useFotosActivas();
  return (
    <div className="text-white">
      <p className="text-sm font-semibold leading-snug mb-2">
        Sacale foto al ticket: te decimos cuánto podías ahorrar y sumás puntos.
      </p>
      <Link
        to={RUTA_CARGAR_TICKET}
        className="flex items-center justify-center gap-2 min-h-12 rounded-2xl bg-white text-marca text-base font-bold shadow-flotante"
      >
        <span aria-hidden="true">{fotos ? "📷" : "🧾"}</span>
        {fotos ? "Subir ticket" : "Anotar mi compra"}
      </Link>
    </div>
  );
}

export default BotonDeTicket;
