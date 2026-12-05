import { Link, useRouteError } from "react-router";
import Titular from "../components/Titular";

/*
  Una seccion que no pudo abrir (2026-12-05). Sin esto, React Router mostraba
  su pantalla en ingles ("Unexpected Application Error! Failed to fetch
  dynamically imported module") sin el menu: pasaba al cambiar de seccion sin
  conexion, o con el sitio abierto desde antes de un deploy cuando la recarga
  automatica (utils/piezaVieja.ts) ya se habia usado. Va dentro del Layout, asi
  que el menu sigue arriba.
*/
export default function ErrorDeSeccion() {
  const error = useRouteError();
  const sinPieza = error instanceof TypeError && /dynamically imported module|importing a module script/i.test(error.message);
  return (
    <>
      <Titular
        antetitulo="No se pudo abrir"
        bajada={
          <p>
            {sinPieza
              ? "Puede ser la conexión, o que Changuito se actualizó mientras lo tenías abierto."
              : "Algo falló al mostrar esta sección. Probá recargar la página."}
          </p>
        }
      >
        Esta sección no cargó
      </Titular>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => window.location.reload()} className="fondo-marca text-white font-bold rounded-2xl min-h-12 px-5">
          Recargar
        </button>
        <Link to="/" className="inline-flex items-center text-tinta-media font-semibold min-h-12 px-3">
          Ir al inicio
        </Link>
      </div>
    </>
  );
}
