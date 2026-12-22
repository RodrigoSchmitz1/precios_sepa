import { useEffect, useState } from "react";
import { Link } from "react-router";
import { ChevronRight, MapPin } from "lucide-react";
import { estadoDePuntos, misPuntos } from "../../api/puntos";
import { useCuenta } from "../../contexto/cuenta";
import { useZona } from "../../contexto/zona";
import { ahorroDelTicket } from "../../utils/ahorroDelMes";
import { formatearPesos, mesEnPalabras } from "../../utils/formato";
import { hoyEnArgentina } from "../../utils/gastos";
import { nombreSegun } from "../../utils/puntos";
import { leerGastosPropios } from "../../utils/tuMes";
import Icono from "../Icono";

/*
  El ahorro de Inicio, en una fila debajo del buscador (openspec
  inicio-con-promos-destacadas): tu ahorro del mes; sin ahorro, la pregunta que
  lleva a Ofertas; sin zona, la invitacion a decir el barrio. No calcula nada que
  sume pedidos a la primera pantalla.
*/

/** El saldo de puntos, solo con los puntos prendidos y con cuenta. No demora Inicio: llega despues. */
function useSaldoDePuntos(): string | null {
  const { cuenta, consultar } = useCuenta();
  const [prendidos, setPrendidos] = useState(false);
  const [saldo, setSaldo] = useState<string | null>(null);

  useEffect(() => {
    let cancelado = false;
    estadoDePuntos().then((e) => {
      if (cancelado || !e.activo) return;
      setPrendidos(true);
      consultar();
    });
    return () => {
      cancelado = true;
    };
  }, [consultar]);

  useEffect(() => {
    if (!prendidos || !cuenta) return;
    let cancelado = false;
    misPuntos()
      .then((p) => {
        if (!cancelado && p.activo) setSaldo(`${p.saldo.toLocaleString("es-AR")} ${nombreSegun(p.saldo, p.nombre)}`);
      })
      // Sin saldo se ve la frase sin los puntos; en Mis gastos se puede reintentar.
      .catch(() => undefined);
    return () => {
      cancelado = true;
    };
  }, [prendidos, cuenta]);

  return prendidos && cuenta ? saldo : null;
}

const FILA = "mx-5 flex min-h-16 items-center gap-2.5 border-b border-linea py-2 font-bold text-tinta";

export default function FraseDeAhorro() {
  const { zona, lista, previa, usarUbicacion, ubicando, errorUbicacion } = useZona();
  const puntos = useSaldoDePuntos();
  const hoy = hoyEnArgentina();
  const ahorros = leerGastosPropios()
    .filter((g) => g.fecha.startsWith(hoy.slice(0, 7)))
    .map((g) => ahorroDelTicket(g).total)
    .filter((total) => total > 0);
  const total = ahorros.reduce((s, a) => s + a, 0);
  // Mientras no cargo la lista de zonas, vale la guardada; undefined: todavia no se sabe.
  const lugar = lista ? zona : previa;

  if (total > 0) {
    return (
      <Link to="/ofertas" viewTransition className={FILA}>
        <span className="min-w-0 flex-1 leading-snug">
          <span className="block">En {mesEnPalabras(hoy)} ahorraste</span>
          <span className="block text-[13px] font-semibold text-tinta-media">
            en {ahorros.length} {ahorros.length === 1 ? "ticket" : "tickets"}
            {puntos ? ` · ${puntos}` : ""}
          </span>
        </span>
        <span className="cifra text-[42px]">{formatearPesos(Math.round(total))}</span>
        <Icono de={ChevronRight} />
      </Link>
    );
  }
  if (lugar === undefined) return <div aria-hidden="true" className={FILA} />;
  if (lugar) {
    return (
      <Link to="/ofertas" viewTransition className={FILA}>
        <span className="flex-1">¿Cuánto podés ahorrar esta semana?</span>
        <Icono de={ChevronRight} />
      </Link>
    );
  }
  return (
    <div className="mx-5 border-b border-linea pb-4">
      <p className="mb-3 text-lg font-extrabold leading-tight tracking-[-0.02em] text-balance text-tinta">Decinos tu barrio y te mostramos dónde sale menos.</p>
      <button
        type="button"
        onClick={usarUbicacion}
        disabled={ubicando}
        className="inline-flex items-center gap-2 min-h-12 rounded-xl fondo-marca px-[18px] text-base font-extrabold text-white transition-[scale] duration-[140ms] ease-[var(--sale)] active:scale-[0.97] disabled:opacity-70"
      >
        <Icono de={MapPin} tam={20} />
        {ubicando ? "Buscando tu ubicación…" : "Usar mi ubicación"}
      </button>
      {errorUbicacion && (
        <p role="alert" className="mt-2 text-sm font-semibold text-alerta">
          {errorUbicacion}
        </p>
      )}
    </div>
  );
}
