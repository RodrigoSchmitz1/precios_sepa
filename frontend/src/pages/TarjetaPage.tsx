import { useState } from "react";
import { Link } from "react-router";
import Titular from "../components/Titular";
import AnotarConsumo, { type DatosConsumo } from "../components/tarjeta/AnotarConsumo";
import ConsumoGuardado from "../components/tarjeta/ConsumoGuardado";
import LoQueViene from "../components/tarjeta/LoQueViene";
import TusTarjetas, { AgregarTarjeta } from "../components/tarjeta/TusTarjetas";
import Carrusel from "../components/tarjeta/Carrusel";
import TarjetaDibujada from "../components/tarjeta/TarjetaDibujada";
import { TARJETA_DE_EJEMPLO, consumosDeEjemplo } from "../utils/tarjetaDeEjemplo";
import { useCuenta } from "../contexto/cuenta";
import { usePromosBancarias } from "../contexto/usePromosBancarias";
import { entidadesDePromos } from "../utils/promosBancarias";
import { gastoAMano, gastoNoSuper, hoyEnArgentina, leerGastos, nuevoId } from "../utils/gastos";
import { sumarGastoDesdeAfuera } from "../utils/sumarGasto";
import { guardarTarjeta, leerTarjeta, MAXIMO_CONSUMOS, proximosPagos, type DatosTarjeta } from "../utils/tarjetaCredito";

/*
  Tarjeta (openspec tarjeta-de-credito): las tarjetas, los consumos anotados a
  mano y lo que se paga cada mes. Aparte de Mis gastos: un consumo pasa solo si
  la persona toca "Sumar a Mis gastos". Todo queda en el telefono.
*/
const PRIMEROS = 30;

export default function TarjetaPage() {
  const [datos, setDatos] = useState<DatosTarjeta>(() => leerTarjeta());
  const [sinGuardar, setSinGuardar] = useState(false);
  const [anotando, setAnotando] = useState(false);
  const [verTodos, setVerTodos] = useState(false);
  const [lleno, setLleno] = useState(false);
  // Sin tarjetas, el formulario de la primera se abre desde el ejemplo.
  const [cargandoPrimera, setCargandoPrimera] = useState(false);
  // Los ids de Mis gastos, para saber que consumo ya esta ahi (se relee al sumar).
  const [idsGastos, setIdsGastos] = useState(() => new Set(leerGastos().map((g) => g.id)));
  const { activo, cuenta } = useCuenta();
  const estadoPromos = usePromosBancarias();
  const entidades = estadoPromos && estadoPromos !== "error" ? entidadesDePromos(estadoPromos.promos) : [];

  const hoy = hoyEnArgentina();
  const mesActual = hoy.slice(0, 7);
  const anio = Number(hoy.slice(0, 4));
  const { tarjetas, consumos } = datos;

  const actualizar = (nuevos: DatosTarjeta) => {
    setDatos(nuevos);
    setSinGuardar(!guardarTarjeta(nuevos));
  };

  const agregarTarjeta = (nombre: string, cierre: number, vence?: number, entidad?: string) => {
    const id = nuevoId();
    setCargandoPrimera(false);
    actualizar({ ...datos, tarjetas: [...tarjetas, { id, nombre, cierre, ...(vence ? { vence } : {}), ...(entidad ? { entidad } : {}) }], ultima_tarjeta: datos.ultima_tarjeta ?? id });
  };

  const anotar = (d: DatosConsumo) => {
    if (consumos.length >= MAXIMO_CONSUMOS) {
      setLleno(true);
      return;
    }
    const ahora = Date.now();
    actualizar({ ...datos, consumos: [...consumos, { ...d, id: nuevoId(), creado: ahora, actualizado: ahora }], ultima_tarjeta: d.tarjeta });
    setAnotando(false);
  };

  const sumarAMisGastos = (id: string, rubro: string | null): string | null => {
    const c = consumos.find((x) => x.id === id);
    if (!c) return null;
    const base = rubro ? gastoNoSuper(rubro, c.fecha, c.total, c.comercio) : gastoAMano(c.comercio, c.fecha, c.total);
    const r = sumarGastoDesdeAfuera({ ...base, de_tarjeta: c.id }, activo === true ? cuenta : null);
    if (!r.ok) return r.motivo === "lleno" ? "Mis gastos está lleno: borrá gastos viejos para sumar este." : "El navegador no deja guardar en Mis gastos.";
    actualizar({ ...datos, consumos: consumos.map((x) => (x.id === id ? { ...x, gasto_id: r.gasto.id, actualizado: Date.now() } : x)) });
    setIdsGastos(new Set(leerGastos().map((g) => g.id)));
    return null;
  };

  const ordenados = [...consumos].sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado - a.creado);
  const mostrados = verTodos ? ordenados : ordenados.slice(0, PRIMEROS);
  const consumosPorTarjeta = new Map<string, number>();
  for (const c of consumos) consumosPorTarjeta.set(c.tarjeta, (consumosPorTarjeta.get(c.tarjeta) ?? 0) + 1);
  const tarjetaInicial = datos.ultima_tarjeta ?? tarjetas[0]?.id ?? "";

  // El ejemplo se dibuja solo sin tarjetas: la pantalla se ve antes de cargar nada.
  const mesesDeEjemplo = tarjetas.length === 0 ? proximosPagos(consumosDeEjemplo(mesActual), [TARJETA_DE_EJEMPLO], mesActual) : [];

  return (
    <div className="max-w-3xl mx-auto">
      <Titular antetitulo="Tarjeta" compacto>
        {consumos.length === 0 ? "Sabé cuánto vas a pagar con la tarjeta" : "Lo que pagás con la tarjeta, mes a mes"}
      </Titular>

      {sinGuardar && (
        <p role="alert" className="rounded-2xl bg-alerta-tenue text-tinta text-sm p-3 mb-4">
          El navegador no deja guardar: lo que anotaste se ve ahora, pero se pierde al cerrar.
        </p>
      )}

      {tarjetas.length === 0 ? (
        <>
          <p className="text-base text-tinta-media mb-4">Una compra en 12 cuotas se anota una sola vez.</p>
          <div className="max-w-sm mx-auto mb-4">
            <TarjetaDibujada
              ejemplo
              tarjeta={TARJETA_DE_EJEMPLO}
              indice={0}
              pago={mesesDeEjemplo[0] ?? null}
              mesActual={mesActual}
            />
          </div>
          {cargandoPrimera ? (
            <section aria-labelledby="titulo-primera" className="tarjeta p-5 sm:p-6 mb-6">
              <h2 id="titulo-primera" className="text-lg font-bold text-tinta mb-3">
                Tu primera tarjeta
              </h2>
              <AgregarTarjeta primera entidades={entidades} onAgregar={agregarTarjeta} onCancelar={() => setCargandoPrimera(false)} />
            </section>
          ) : (
            <button type="button" onClick={() => setCargandoPrimera(true)} className="w-full fondo-marca text-white font-bold rounded-2xl min-h-12 px-5 mb-6">
              Cargar mi tarjeta
            </button>
          )}
          <LoQueViene meses={mesesDeEjemplo} mesActual={mesActual} variasTarjetas={false} />
        </>
      ) : (
        <>
          <Carrusel tarjetas={tarjetas} consumos={consumos} mesActual={mesActual} />
          {anotando ? (
            <AnotarConsumo tarjetas={tarjetas} consumos={consumos} tarjetaInicial={tarjetaInicial} onGuardar={anotar} onCancelar={() => setAnotando(false)} />
          ) : (
            <button
              type="button"
              onClick={() => {
                setAnotando(true);
                setLleno(false);
              }}
              className="w-full fondo-marca text-white font-bold rounded-2xl min-h-12 px-5 mb-6"
            >
              + Anotar un consumo
            </button>
          )}
          {lleno && (
            <p role="alert" className="rounded-2xl bg-alerta-tenue text-tinta text-sm p-3 mb-4">
              Llegaste a {MAXIMO_CONSUMOS.toLocaleString("es-AR")} consumos. Borrá consumos viejos para anotar más.
            </p>
          )}

          {consumos.length > 0 && <LoQueViene meses={proximosPagos(consumos, tarjetas, mesActual)} mesActual={mesActual} variasTarjetas={tarjetas.length > 1} />}

          {consumos.length > 0 && (
            <section aria-labelledby="titulo-consumos" className="mb-6">
              <h2 id="titulo-consumos" className="text-lg font-bold text-tinta mb-1">
                Tus consumos
              </h2>
              <p className="text-xs text-tinta-media mb-2">
                No suman solos a <Link to="/gastos" className="py-1 underline">Mis gastos</Link>: tocá uno para sumarlo.
              </p>
              <ul className="grid gap-2">
                {mostrados.map((c) => (
                  <ConsumoGuardado
                    key={`${c.id}-${c.actualizado}`}
                    consumo={c}
                    tarjetas={tarjetas}
                    consumos={consumos}
                    enMisGastos={!!c.gasto_id && idsGastos.has(c.gasto_id)}
                    anioActual={anio}
                    onEditar={(d) => actualizar({ ...datos, consumos: consumos.map((x) => (x.id === c.id ? { ...x, ...d, actualizado: Date.now() } : x)) })}
                    onBorrar={() => actualizar({ ...datos, consumos: consumos.filter((x) => x.id !== c.id) })}
                    onSumar={(rubro) => sumarAMisGastos(c.id, rubro)}
                  />
                ))}
              </ul>
              {!verTodos && ordenados.length > PRIMEROS && (
                <button type="button" onClick={() => setVerTodos(true)} className="mt-2 font-bold text-marca min-h-11 px-1">
                  Ver los {ordenados.length} consumos
                </button>
              )}
            </section>
          )}

          <TusTarjetas
            entidades={entidades}
            tarjetas={tarjetas}
            consumosPorTarjeta={consumosPorTarjeta}
            onAgregar={agregarTarjeta}
            onCambiar={(t) => actualizar({ ...datos, tarjetas: tarjetas.map((x) => (x.id === t.id ? t : x)) })}
            onSacar={(id) => {
              const quedan = tarjetas.filter((t) => t.id !== id);
              actualizar({
                tarjetas: quedan,
                consumos: consumos.filter((c) => c.tarjeta !== id),
                ...(datos.ultima_tarjeta && datos.ultima_tarjeta !== id ? { ultima_tarjeta: datos.ultima_tarjeta } : quedan[0] ? { ultima_tarjeta: quedan[0].id } : {}),
              });
            }}
          />
        </>
      )}
    </div>
  );
}
