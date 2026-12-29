import { useState } from "react";
import { Link } from "react-router";
import { ChevronRight } from "lucide-react";
import Icono from "../Icono";
import { useCuenta } from "../../contexto/cuenta";
import * as api from "../../api/cuentas";
import { entrarAlHogar, sincronizar } from "../../utils/sincronizar";
import { leerGastos } from "../../utils/gastos";
import { BotonesInicio } from "../cuenta/SeccionCuenta";

/*
  El hogar compartido (openspec gastos-compartidos): sin hogar, la tarjeta
  "Compartir con mi hogar"; con hogar, una fila que lleva a "Tu hogar"
  (pages/HogarPage).
*/

const mensajeDe = (e: unknown) =>
  e instanceof api.FallaCuenta && e.estado !== 0 ? e.message : "No se pudo completar. Probá de nuevo con conexión.";

export function TarjetaCompartir() {
  const { activo, cuenta, recargar } = useCuenta();
  const [paso, setPaso] = useState<"inicio" | "preguntar" | "creando" | "pide_cuenta">("inicio");
  const [error, setError] = useState<string | null>(null);
  if (activo !== true || cuenta?.hogar) return null;
  const anteriores = leerGastos().filter((g) => !g.solo_en_telefono).length;

  const crear = async (sumar: boolean) => {
    setPaso("creando");
    setError(null);
    try {
      // Lo que falte subir va antes: el servidor copia lo que tiene.
      await sincronizar();
      const r = await api.crearHogar(sumar);
      entrarAlHogar(r, sumar, true);
      recargar();
    } catch (e) {
      setError(mensajeDe(e));
      setPaso("inicio");
    }
  };

  return (
    <section aria-labelledby="titulo-compartir" className="tarjeta p-5 sm:p-6 mb-4">
      <h2 id="titulo-compartir" className="text-base font-bold text-tinta">
        Compartir con mi hogar
      </h2>
      <p className="text-sm text-tinta-media mt-1 mb-3 leading-relaxed">
        Cargan los gastos entre todos, cada uno desde su teléfono, y la app lleva quién pagó y cuánto le debe uno al otro. Sin Excel.
      </p>
      {error && (
        <p role="alert" className="rounded-2xl bg-alerta-tenue text-tinta text-sm p-3 mb-3">
          {error}
        </p>
      )}
      {!cuenta && paso === "pide_cuenta" ? (
        <>
          <p className="text-sm text-tinta mb-2">Para compartir hace falta una cuenta: así cada uno ve los gastos del hogar desde su teléfono.</p>
          <BotonesInicio />
        </>
      ) : !cuenta ? (
        <button type="button" onClick={() => setPaso("pide_cuenta")} className="fondo-marca text-white font-bold rounded-2xl min-h-12 px-5">
          Compartir con mi hogar
        </button>
      ) : paso === "preguntar" ? (
        <div className="grid gap-2">
          <p className="text-sm text-tinta">
            ¿Sumás tus {anteriores} gastos anteriores al hogar? Quedan con "Pagó {cuenta.nombre}" y a tu cargo; después podés repartir cada uno.
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void crear(true)} className="fondo-marca text-white font-bold rounded-2xl min-h-11 px-4">
              Sí, sumarlos
            </button>
            <button type="button" onClick={() => void crear(false)} className="rounded-2xl border border-linea-fuerte min-h-11 px-4 font-bold text-tinta">
              No, empezar de cero
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={paso === "creando"}
          onClick={() => (anteriores > 0 ? setPaso("preguntar") : void crear(false))}
          className="fondo-marca text-white font-bold rounded-2xl min-h-12 px-5 disabled:opacity-60"
        >
          {paso === "creando" ? "Creando…" : "Crear un hogar"}
        </button>
      )}
    </section>
  );
}

/** Desde Mis gastos, la fila que lleva a "Tu hogar". */
export function FilaHogar() {
  const { activo, cuenta } = useCuenta();
  if (activo !== true || !cuenta?.hogar) return null;
  const cuantos = cuenta.hogar.miembros.filter((m) => !m.ex).length;
  return (
    <Link to="/gastos/hogar" className="tarjeta mb-4 flex min-h-16 items-center justify-between gap-3 px-5 sm:px-6 font-bold text-tinta">
      Tu hogar · {cuantos} {cuantos === 1 ? "persona" : "personas"}
      <Icono de={ChevronRight} />
    </Link>
  );
}
