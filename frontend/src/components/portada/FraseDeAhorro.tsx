import { useEffect, useState } from "react";
import { Link } from "react-router";
import { MapPin } from "lucide-react";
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
  Lo primero de Inicio (openspec estilo-nuevo-e-inicio), sobre el violeta: tu
  ahorro del mes; sin ahorro, la pregunta que lleva a Ofertas; sin zona, la
  invitacion a decir el barrio. No calcula nada que sume pedidos a la primera
  pantalla.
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

const INVITA = "block text-[27px] leading-[1.14] font-extrabold tracking-[-0.03em] text-balance";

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
      <Link to="/ofertas" viewTransition className="block focus-visible:outline-lima">
        <span className="block text-lg font-semibold">En {mesEnPalabras(hoy)} ahorraste</span>
        <span className="cifra block mt-1.5 mb-1 -ml-0.5 text-[92px] max-[361px]:text-[78px] text-lima">{formatearPesos(Math.round(total))}</span>
        <span className="block text-[15px] font-semibold text-white/85">
          en {ahorros.length} {ahorros.length === 1 ? "ticket" : "tickets"}
          {puntos ? ` · ${puntos}` : ""}
        </span>
      </Link>
    );
  }
  if (lugar === undefined) return <div aria-hidden="true" className="h-[62px]" />;
  if (lugar) {
    return (
      <Link to="/ofertas" viewTransition className={`${INVITA} focus-visible:outline-lima`}>
        ¿Cuánto podés ahorrar esta semana?
      </Link>
    );
  }
  return (
    <div>
      <p className={`${INVITA} mb-4`}>Decinos tu barrio y te mostramos dónde sale menos.</p>
      <button
        type="button"
        onClick={usarUbicacion}
        disabled={ubicando}
        className="inline-flex items-center gap-2 min-h-12 rounded-xl bg-lima px-[18px] text-base font-extrabold text-sobre-lima focus-visible:outline-white transition-[scale] duration-[140ms] ease-[var(--sale)] active:scale-[0.97] disabled:opacity-70"
      >
        <Icono de={MapPin} tam={20} />
        {ubicando ? "Buscando tu ubicación…" : "Usar mi ubicación"}
      </button>
      {errorUbicacion && (
        <p role="alert" className="mt-2 text-sm font-semibold">
          {errorUbicacion}
        </p>
      )}
    </div>
  );
}
