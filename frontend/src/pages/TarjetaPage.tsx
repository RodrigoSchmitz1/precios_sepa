import { useState } from "react";
import { Link } from "react-router";
import { Plus } from "lucide-react";
import AnotarConsumo, { type DatosConsumo } from "../components/tarjeta/AnotarConsumo";
import ConsumoGuardado from "../components/tarjeta/ConsumoGuardado";
import TusTarjetas, { AgregarTarjeta } from "../components/tarjeta/TusTarjetas";
import Rueda from "../components/tarjeta/Rueda";
import Meses from "../components/tarjeta/Meses";
import PromoDeTarjeta from "../components/tarjeta/PromoDeTarjeta";
import { textoDeCierre } from "../components/tarjeta/cierre";
import { importe, pesosYDolares } from "../components/tarjeta/formato";
import CifraGrande from "../components/CifraGrande";
import CifraAnimada from "../components/paneles/CifraAnimada";
import Fila from "../components/Fila";
import Hoja from "../components/Hoja";
import Icono from "../components/Icono";
import Pestanas from "../components/Pestanas";
import { TARJETA_DE_EJEMPLO, consumosDeEjemplo } from "../utils/tarjetaDeEjemplo";
import { useCuenta } from "../contexto/cuenta";
import { useHoja } from "../contexto/useHoja";
import { usePromosBancarias } from "../contexto/usePromosBancarias";
import { entidadesDePromos } from "../utils/promosBancarias";
import { gastoAMano, gastoNoSuper, hoyEnArgentina, leerGastos, nuevoId } from "../utils/gastos";
import { sumarGastoDesdeAfuera } from "../utils/sumarGasto";
import { cierreDeHoy, mesDeEntrada } from "../utils/tarjetaDePromo";
import { guardarTarjeta, leerTarjeta, MAXIMO_CONSUMOS, nombreDelMes, proximosPagos, sumarMeses, type DatosTarjeta } from "../utils/tarjetaCredito";

/*
  Tarjetas (openspec tarjeta-de-credito y gastos-y-tarjetas-con-estilo-nuevo):
  las tarjetas en una rueda, lo que se paga cada mes en bloques y las compras
  anotadas a mano. Aparte de Mis gastos: un consumo pasa solo si la persona toca
  "Sumar a Mis gastos". Todo queda en el telefono.
*/
const PRIMEROS = 30;

const enLista = (partes: string[]) => (partes.length <= 1 ? partes.join("") : `${partes.slice(0, -1).join(", ")} y ${partes.at(-1)}`);

export default function TarjetaPage() {
  const [datos, setDatos] = useState<DatosTarjeta>(() => leerTarjeta());
  const [sinGuardar, setSinGuardar] = useState(false);
  const [verTodos, setVerTodos] = useState(false);
  const [todosAbierto, setTodosAbierto] = useState(false);
  const [lleno, setLleno] = useState(false);
  const [frenteElegido, setFrente] = useState(0);
  const [mesElegido, setMesElegido] = useState<string | null>(null);
  const [juntas, setJuntas] = useState(false);
  // Los ids de Mis gastos, para saber que consumo ya esta ahi (se relee al sumar).
  const [idsGastos, setIdsGastos] = useState(() => new Set(leerGastos().map((g) => g.id)));
  const { activo, cuenta } = useCuenta();
  const { hoja, abrir, cerrar } = useHoja();
  const estadoPromos = usePromosBancarias();
  const promos = estadoPromos && estadoPromos !== "error" ? estadoPromos.promos : [];
  const entidades = entidadesDePromos(promos);

  const hoy = hoyEnArgentina();
  const mesActual = hoy.slice(0, 7);
  const anio = Number(hoy.slice(0, 4));
  const { tarjetas, consumos } = datos;
  // El ejemplo se dibuja solo sin tarjetas: la pantalla se ve antes de cargar nada.
  const ejemplo = tarjetas.length === 0;
  const lasTarjetas = ejemplo ? [TARJETA_DE_EJEMPLO] : tarjetas;
  const losConsumos = ejemplo ? consumosDeEjemplo(mesActual) : consumos;
  const frente = Math.min(frenteElegido, lasTarjetas.length - 1);
  const tarjeta = lasTarjetas[frente];
  const todas = juntas && lasTarjetas.length > 1;

  const meses = proximosPagos(todas ? losConsumos : losConsumos.filter((c) => c.tarjeta === tarjeta.id), lasTarjetas, mesActual);
  const entrada = mesDeEntrada(hoy, tarjeta.vence, meses.map((m) => m.mes));
  const mes = meses.some((m) => m.mes === mesElegido) ? mesElegido! : entrada;
  const delMes = meses.find((m) => m.mes === mes);
  const pesos = delMes?.pesos ?? 0;
  const dolares = delMes?.dolares ?? 0;
  const soloDolares = pesos <= 0 && dolares > 0;
  const cifra = soloDolares ? importe(dolares, "USD") : importe(pesos);
  const terminan = delMes?.terminan.map((c) => c.comercio) ?? [];
  const cierre = !ejemplo && !todas && mes === entrada ? cierreDeHoy(hoy, tarjeta.cierre) : null;
  const elMes = nombreDelMes(mes, anio);

  const actualizar = (nuevos: DatosTarjeta) => {
    setDatos(nuevos);
    setSinGuardar(!guardarTarjeta(nuevos));
  };

  const ponerAlFrente = (i: number) => {
    setFrente(i);
    if (!todas) setMesElegido(null);
  };

  const agregarTarjeta = (nombre: string, cierreNuevo: number, vence?: number, entidad?: string) => {
    const id = nuevoId();
    actualizar({
      ...datos,
      tarjetas: [...tarjetas, { id, nombre, cierre: cierreNuevo, ...(vence ? { vence } : {}), ...(entidad ? { entidad } : {}) }],
      ultima_tarjeta: datos.ultima_tarjeta ?? id,
    });
  };

  const anotar = (d: DatosConsumo) => {
    if (consumos.length >= MAXIMO_CONSUMOS) {
      setLleno(true);
      cerrar();
      return;
    }
    const ahora = Date.now();
    actualizar({ ...datos, consumos: [...consumos, { ...d, id: nuevoId(), creado: ahora, actualizado: ahora }], ultima_tarjeta: d.tarjeta });
    // Queda a la vista lo anotado: su tarjeta y su primer mes.
    setFrente(Math.max(0, tarjetas.findIndex((t) => t.id === d.tarjeta)));
    setMesElegido(d.primera_cuota);
    cerrar();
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

  const guardado = (c: DatosTarjeta["consumos"][number], cuota?: { numero: number; monto: number }) => (
    <ConsumoGuardado
      key={`${c.id}-${c.actualizado}`}
      consumo={c}
      cuota={cuota}
      tarjetas={tarjetas}
      consumos={consumos}
      enMisGastos={!!c.gasto_id && idsGastos.has(c.gasto_id)}
      anioActual={anio}
      onEditar={(d) => actualizar({ ...datos, consumos: consumos.map((x) => (x.id === c.id ? { ...x, ...d, actualizado: Date.now() } : x)) })}
      onBorrar={() => actualizar({ ...datos, consumos: consumos.filter((x) => x.id !== c.id) })}
      onSumar={(rubro) => sumarAMisGastos(c.id, rubro)}
    />
  );

  const irATusTarjetas = () => {
    const fila = document.querySelector<HTMLDetailsElement>("#tus-tarjetas details");
    if (!fila) return;
    fila.open = true;
    fila.scrollIntoView?.({ block: "start", behavior: "smooth" });
  };

  const ordenados = [...consumos].sort((a, b) => b.fecha.localeCompare(a.fecha) || b.creado - a.creado);
  const consumosPorTarjeta = new Map<string, number>();
  for (const c of consumos) consumosPorTarjeta.set(c.tarjeta, (consumosPorTarjeta.get(c.tarjeta) ?? 0) + 1);

  return (
    <div className="-mx-5 -mt-10 -mb-10 bg-[#14123a] text-white">
      <div className="mx-auto max-w-3xl px-5 pt-3">
        <h1 className="sr-only">Tarjetas</h1>
        <Pestanas sobreNoche />

        {sinGuardar && (
          <p role="alert" className="mb-3 rounded-2xl bg-alerta-tenue p-3 text-sm text-tinta">
            El navegador no deja guardar: lo que anotaste se ve ahora, pero se pierde al cerrar.
          </p>
        )}

        <Rueda tarjetas={lasTarjetas} frente={frente} onFrente={ponerAlFrente} onCambiar={ejemplo ? undefined : irATusTarjetas} hoy={hoy} ejemplo={ejemplo} />

        {ejemplo ? (
          <div className="mt-3 text-center">
            <p className="mx-auto max-w-sm text-balance text-[21px] font-extrabold leading-tight tracking-[-0.02em]">
              Anotá una compra en cuotas una sola vez y mirá cuánto pagás cada mes.
            </p>
            <button type="button" onClick={() => abrir("primera")} className="mt-4 min-h-[54px] w-full rounded-[14px] bg-lima px-5 text-[17px] font-extrabold text-sobre-lima">
              Cargar mi tarjeta
            </button>
          </div>
        ) : (
          <div className="mt-2 text-center">
            <p className="font-bold" aria-live="polite">
              {!todas && tarjeta.vence ? `El ${tarjeta.vence} de ${elMes} pagás` : `En ${elMes} pagás`}
            </p>
            <div data-total className="mt-1">
              <CifraGrande texto={cifra} maximo={96}>
                <CifraAnimada valor={soloDolares ? dolares : pesos} clave="tarjeta.pago" formato={(n) => importe(n, soloDolares ? "USD" : "ARS")} />
              </CifraGrande>
            </div>
            {pesos > 0 && dolares > 0 && <p className="mt-1 text-lg font-extrabold">y {importe(dolares, "USD")}</p>}
            {!delMes && <p className="mt-2 text-sm font-semibold text-white/80">No tenés cuotas por pagar desde este mes.</p>}
            {terminan.length > 0 && <p className="mt-2 text-sm font-bold">Terminás de pagar: {enLista(terminan)}.</p>}
            {cierre && (
              <p className="mt-2 text-sm font-semibold text-white/80">
                {textoDeCierre(hoy, tarjeta.cierre)}. Lo que compres hoy lo pagás {cierre.paga > sumarMeses(mesActual, 1) ? "recién " : ""}en{" "}
                {nombreDelMes(cierre.paga, anio)}, según el cierre cargado.
              </p>
            )}
            {todas && delMes && (
              <p className="mt-2 text-sm font-semibold text-white/80">
                {delMes.porTarjeta.map((t) => `${t.tarjeta.nombre}: ${pesosYDolares(t.pesos, t.dolares)}`).join(" · ")}
              </p>
            )}
          </div>
        )}

        {lasTarjetas.length > 1 && (
          <div role="group" aria-label="Qué sumar" className="mt-3 flex justify-center gap-1">
            {(
              [
                [false, "Esta tarjeta"],
                [true, `Las ${lasTarjetas.length} juntas`],
              ] as const
            ).map(([valor, etiqueta]) => (
              <button
                key={etiqueta}
                type="button"
                aria-pressed={todas === valor}
                onClick={() => setJuntas(valor)}
                className={`min-h-11 rounded-xl px-4 text-sm font-bold ${todas === valor ? "bg-white text-[#14123a]" : "bg-white/10"}`}
              >
                {etiqueta}
              </button>
            ))}
          </div>
        )}

        {meses.length > 0 && (
          <div className="mt-4">
            <Meses meses={meses} mesActual={mesActual} elegido={mes} onElegir={setMesElegido} />
          </div>
        )}

        {!ejemplo && <PromoDeTarjeta promos={promos} entidad={tarjeta.entidad} hoy={hoy} onElegirBanco={entidades.length > 0 ? irATusTarjetas : undefined} />}
      </div>

      <div className="mt-5 rounded-t-[26px] bg-papel text-tinta">
        <div className="mx-auto max-w-3xl px-5 pt-5 pb-8">
          <h2 className="text-[21px] font-extrabold tracking-[-0.025em]">{ejemplo ? `Un ejemplo de ${elMes}` : `Lo que pagás en ${elMes}`}</h2>
          {!ejemplo && (
            <button
              type="button"
              onClick={() => {
                setLleno(false);
                abrir("compra");
              }}
              className="fondo-marca mt-3 inline-flex min-h-[54px] w-full items-center justify-center gap-1.5 rounded-[14px] px-5 text-[17px] font-extrabold text-white"
            >
              <Icono de={Plus} /> Anotar una compra
            </button>
          )}
          {lleno && (
            <p role="alert" className="mt-3 rounded-2xl bg-alerta-tenue p-3 text-sm text-tinta">
              Llegaste a {MAXIMO_CONSUMOS.toLocaleString("es-AR")} consumos. Borrá consumos viejos para anotar más.
            </p>
          )}
          <ul aria-label={`Cuotas de ${elMes}`} className="mt-3">
            {delMes?.cuotas.map((q) =>
              ejemplo ? (
                <li key={q.consumo.id} className="flex items-center justify-between gap-3 border-t border-linea py-3 first:border-0">
                  <span className="min-w-0 font-bold">
                    {q.consumo.comercio} · cuota {q.numero} de {q.consumo.cuotas}
                  </span>
                  <span className="cifra text-[27px]">{importe(q.monto, q.consumo.moneda)}</span>
                </li>
              ) : (
                guardado(q.consumo, { numero: q.numero, monto: q.monto })
              ),
            )}
          </ul>

          {!ejemplo && (
            <div className="mt-4">
              {consumos.length > 0 && (
                <Fila titulo="Todas tus compras">
                  {/* Se arma recien al abrir: son hasta 2.000. */}
                  <div
                    ref={(e) => {
                      const fila = e?.closest("details");
                      if (fila) fila.ontoggle = () => setTodosAbierto(fila.open);
                    }}
                  >
                    <p className="mb-2 text-xs text-tinta-media">
                      No suman solos a{" "}
                      <Link to="/gastos" className="py-1 underline">
                        Mis gastos
                      </Link>
                      : tocá uno para sumarlo.
                    </p>
                    {todosAbierto && <ul aria-label="Todas tus compras">{(verTodos ? ordenados : ordenados.slice(0, PRIMEROS)).map((c) => guardado(c))}</ul>}
                    {!verTodos && ordenados.length > PRIMEROS && (
                      <button type="button" onClick={() => setVerTodos(true)} className="mt-2 min-h-11 px-1 font-bold text-marca">
                        Ver los {ordenados.length} consumos
                      </button>
                    )}
                  </div>
                </Fila>
              )}
              <div id="tus-tarjetas">
                <Fila titulo="Agregar o cambiar tarjetas" detalle={tarjetas.map((t) => t.nombre).join(", ")}>
                  <TusTarjetas
                    entidades={entidades}
                    tarjetas={tarjetas}
                    consumosPorTarjeta={consumosPorTarjeta}
                    onAgregar={agregarTarjeta}
                    onCambiar={(t) => actualizar({ ...datos, tarjetas: tarjetas.map((x) => (x.id === t.id ? t : x)) })}
                    onSacar={(id) => {
                      const quedan = tarjetas.filter((t) => t.id !== id);
                      setFrente(0);
                      setMesElegido(null);
                      actualizar({
                        tarjetas: quedan,
                        consumos: consumos.filter((c) => c.tarjeta !== id),
                        ...(datos.ultima_tarjeta && datos.ultima_tarjeta !== id ? { ultima_tarjeta: datos.ultima_tarjeta } : quedan[0] ? { ultima_tarjeta: quedan[0].id } : {}),
                      });
                    }}
                  />
                </Fila>
              </div>
            </div>
          )}
        </div>
      </div>

      {hoja === "compra" && !ejemplo && (
        <Hoja titulo="Anotar una compra" onCerrar={cerrar}>
          <AnotarConsumo tarjetas={tarjetas} consumos={consumos} tarjetaInicial={tarjeta.id} onGuardar={anotar} onCancelar={cerrar} />
        </Hoja>
      )}
      {hoja === "primera" && ejemplo && (
        <Hoja titulo="Tu primera tarjeta" onCerrar={cerrar}>
          <AgregarTarjeta
            primera
            entidades={entidades}
            onAgregar={(...t) => {
              agregarTarjeta(...t);
              cerrar();
            }}
            onCancelar={cerrar}
          />
        </Hoja>
      )}
    </div>
  );
}
