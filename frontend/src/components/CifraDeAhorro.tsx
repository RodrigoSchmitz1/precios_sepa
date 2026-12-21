import { useEffect, type ReactNode } from "react";
import { Link } from "react-router";
import { useLista } from "../contexto/lista";
import { useNumeroQueCuenta } from "../contexto/useNumeroQueCuenta";
import { claveDeCotizacion, useCotizacionLista } from "../contexto/useCotizacionLista";
import { useZona } from "../contexto/zona";
import type { CanastaPorCadena } from "../types";
import { ahorroDelMes } from "../utils/ahorroDelMes";
import { cifraDeAhorro } from "../utils/cifraDeAhorro";
import { formatearPesos } from "../utils/formato";
import { hoyEnArgentina } from "../utils/gastos";
import { vistaDeLista } from "../utils/listaEnZona";
import { cambioDeLaSemana, guardarRegistroSemana, huellaDeLista, leerRegistroSemana, lunesDe, registrarSemana } from "../utils/listaSemana";
import { leerGastosPropios } from "../utils/tuMes";
import { cadenasVisibles } from "../utils/zona";
import { BotonVerEjemplo } from "./EjemploDeCompra";
import PreguntaZona from "./PreguntaZona";

/*
  Lo primero de la portada: una sola cifra en pesos sobre la persona (openspec
  portada-del-ahorro). Reemplaza a la tarjeta "tu compra"; la regla esta en
  utils/cifraDeAhorro.
*/
function CifraDeAhorro({ canasta }: { canasta: CanastaPorCadena | null | undefined }) {
  const { lista, esEjemplo } = useLista();
  const { zona, lista: zonaLista } = useZona();
  const cadenasZona = zona?.cadenas ?? [];
  // Sin zona no se cotiza: no se nombra una cadena del pais.
  const clave = zona && zonaLista ? claveDeCotizacion(lista, cadenasZona) : "";
  // La misma cotizacion que Con que pagar esta semana: un solo pedido.
  const cotizacion = useCotizacionLista(clave);
  const vista = cotizacion && zona ? vistaDeLista(cotizacion, cadenasVisibles(zona)) : null;
  // Si ningun producto se vende cerca, la vista es la del pais: aca no se compara.
  const deLaZona = vista ? (vista.alcance === "zona" ? vista.completas : []) : null;
  const hoy = hoyEnArgentina();
  const mes = hoy.slice(0, 7);
  const cifra = cifraDeAhorro({
    ahorroDelMes: ahorroDelMes(leerGastosPropios().filter((g) => g.fecha.startsWith(mes))).total,
    zonaSabida: Boolean(zonaLista),
    cadenasZona: zona ? zona.cadenas : null,
    hayLista: lista.length > 0,
    completas: deLaZona,
    canasta,
  });

  const barata = deLaZona && deLaZona.length > 0 ? deLaZona.reduce((a, b) => (b.total < a.total ? b : a)) : null;
  // La semana se compara solo con la lista propia: el ejemplo no es "tu lista".
  const actual =
    barata && !esEjemplo
      ? { semana: lunesDe(hoy), huella: huellaDeLista(lista, cadenasZona), cadena: barata.cadena, total: barata.total }
      : null;
  const cambio = actual ? cambioDeLaSemana(leerRegistroSemana(), actual) : null;
  const claveSemana = actual ? JSON.stringify(actual) : "";
  useEffect(() => {
    if (!claveSemana) return;
    guardarRegistroSemana(registrarSemana(leerRegistroSemana(), JSON.parse(claveSemana)));
  }, [claveSemana]);

  if (cifra.tipo === "sin_zona") {
    return (
      <Tarjeta>
        <PreguntaZona className="!border-0 !p-0 !bg-transparent" texto="Elegí tu zona y te decimos cuánto podés ahorrar." />
        {lista.length === 0 && <BotonVerEjemplo claro className="mt-2" />}
      </Tarjeta>
    );
  }

  const n = lista.length;
  const productos = `${n} ${n === 1 ? "producto" : "productos"}`;
  const cambioSemana = cambio !== null && Math.abs(cambio) >= 1 && (
    <p className="text-sm text-tinta-media">
      Esta semana tu compra sale <strong className="numero">{formatearPesos(Math.abs(cambio))}</strong>{" "}
      {cambio < 0 ? "menos" : "más"} que la semana pasada.
    </p>
  );
  const sinLista = (
    <div className="mt-1 flex flex-wrap items-center gap-x-3">
      <BotonVerEjemplo claro />
      <Accion a="/lista" texto="Armar mi compra" />
    </div>
  );

  // Con lista, si la cotizacion fallo no se queda "calculando": cae en "mira donde te conviene".
  if (cifra.tipo === "cargando" && n === 0) {
    return (
      <Tarjeta>
        <p className="min-h-24 text-sm text-tinta-suave" aria-busy="true">Calculando tu ahorro…</p>
      </Tarjeta>
    );
  }

  if (cifra.tipo === "ahorraste") {
    return (
      <Tarjeta>
        <Cifra antes="Este mes ahorraste" monto={cifra.monto} />
        <p className="text-sm text-tinta-media">Entre lo que marcan tus tickets y las promos de tu banco.</p>
        {barata && (
          <p className="text-sm text-tinta-media">
            Tu compra sale menos en <strong>{barata.cadena}</strong> ({formatearPesos(barata.total)}).
          </p>
        )}
        {cambioSemana}
        <Accion a="/mes" texto="Ver tu mes" />
      </Tarjeta>
    );
  }

  if (cifra.tipo === "podes") {
    const { barata: menor, cara } = cifra;
    const queCompra =
      cifra.base === "canasta"
        ? cifra.categorias
          ? `Por semana, ${cifra.categorias.comparadas} de las ${cifra.categorias.total} categorías de la canasta básica de un adulto`
          : "La canasta básica de un adulto por semana"
        : esEjemplo ? `Una compra de ejemplo de ${productos}` : `Tus ${productos}`;
    const verbo = (cifra.base === "lista" && !esEjemplo && n > 1) || cifra.categorias ? "salen" : "sale";
    return (
      <Tarjeta>
        <Cifra antes="Esta semana podés ahorrar" monto={cifra.monto} despues="en tu zona" />
        <p className="text-sm text-tinta-media">
          {queCompra} {verbo} <span className="numero">{formatearPesos(menor.total)}</span> en <strong>{menor.cadena}</strong> y{" "}
          <span className="numero">{formatearPesos(cara.total)}</span> en <strong>{cara.cadena}</strong>.
        </p>
        {cambioSemana}
        {cifra.base === "lista" ? <Accion a="/lista" texto="Ver mi compra" /> : sinLista}
      </Tarjeta>
    );
  }

  return (
    <Tarjeta>
      <p className="font-display text-xl text-tinta">¿Dónde te conviene tu compra?</p>
      {n === 0 ? (
        <>
          <p className="text-sm text-tinta-media">Armá tu lista y te decimos en qué súper cerca sale menos.</p>
          {sinLista}
        </>
      ) : (
        <>
          <p className="text-sm text-tinta-media">
            {esEjemplo ? "Una compra de ejemplo de " : "Tus "}
            {productos}
            {barata ? (
              <>
                {" "}
                {esEjemplo || n === 1 ? "sale" : "salen"} <span className="numero">{formatearPesos(barata.total)}</span> en{" "}
                <strong>{barata.cadena}</strong>.
              </>
            ) : (
              ": mirá dónde te conviene."
            )}
          </p>
          <Accion a="/lista" texto="Ver mi compra" />
        </>
      )}
    </Tarjeta>
  );
}

function Tarjeta({ children }: { children: ReactNode }) {
  return (
    <section aria-label="Tu ahorro" className="rounded-3xl bg-papel text-tinta p-4 shadow-flotante">
      {children}
    </section>
  );
}

function Cifra({ antes, monto, despues }: { antes: string; monto: number; despues?: string }) {
  // La cifra se lee primero y ya en su valor: solo se anima si cambia mientras la mirás (otra zona, otra lista).
  const queCuenta = useNumeroQueCuenta(monto);
  return (
    <p className="mb-1">
      <span className="block text-sm font-bold text-tinta-media">{antes}</span>{" "}
      <span className="block font-display text-5xl leading-none text-ahorro numero">{formatearPesos(Math.round(queCuenta))}</span>{" "}
      {despues && <span className="block text-sm font-bold text-tinta-media">{despues}</span>}
    </p>
  );
}

function Accion({ a, texto }: { a: string; texto: string }) {
  return (
    <Link to={a} className="inline-block py-1.5 text-sm font-bold text-marca hover:underline">
      {texto} →
    </Link>
  );
}

export default CifraDeAhorro;
