import { useMemo, useState } from "react";
import type { ComercioLeido, Gasto } from "../../types";
import { gastoDeComercio, hoyEnArgentina, yaCargado } from "../../utils/gastos";
import { memoriaDeGastos } from "../../utils/memoriaDeGastos";
import {
  ICONO_NUEVO,
  MAXIMO_RUBROS,
  agregarRubro,
  nombreSugerido,
  problemaDelNombre,
  rubroParaVolverAAgregar,
  rubroPropuesto,
  volverAAgregar,
  type RubroNoSuper,
} from "../../utils/rubrosNoSuper";
import { leerMonto, montoParaEscribir } from "./monto";
import CampoMonto from "./CampoMonto";
import EditarRubro from "./EditarRubro";
import QuienPago from "../hogar/QuienPago";
import { useQuienPago } from "../../contexto/useQuienPago";

/*
  Un ticket, nota o comprobante de un comercio que no es un super (openspec
  tickets-de-otros-comercios): comercio, total, fecha y rubro. Nada se guarda sin
  que el usuario lo confirme.
*/
export default function TicketDeComercio({
  comercio,
  gastos,
  rubros,
  rubrosDelSuper,
  onCambiarRubros,
  onGuardar,
  onOtraFoto,
  onCancelar,
}: {
  comercio: ComercioLeido;
  gastos: Gasto[];
  rubros: RubroNoSuper[];
  /** Los rubros de los productos: un rubro propio no repite esos nombres. */
  rubrosDelSuper: string[];
  onCambiarRubros: (lista: RubroNoSuper[]) => void;
  onGuardar: (gasto: Gasto) => void;
  onOtraFoto: () => void;
  onCancelar: () => void;
}) {
  const [propuesto] = useState(() => rubroPropuesto(comercio, rubros, memoriaDeGastos(gastos)));
  const [rubro, setRubro] = useState(propuesto);
  const [nombre, setNombre] = useState(comercio.nombre ?? "");
  const [fecha, setFecha] = useState(comercio.fecha ?? hoyEnArgentina());
  const [totalTexto, setTotalTexto] = useState(comercio.total != null ? montoParaEscribir(comercio.total) : "");
  const [creando, setCreando] = useState(false);
  const [confirmarDuplicado, setConfirmarDuplicado] = useState(false);
  const quien = useQuienPago();

  // El propuesto va primero: los chips se deslizan y tiene que verse sin tocar nada.
  const chips = useMemo(() => [...rubros].sort((a, b) => Number(b.clave === propuesto) - Number(a.clave === propuesto)), [rubros, propuesto]);
  const paraAgregar = rubroParaVolverAAgregar(comercio.tipo_comercio, rubros);
  const elegido = rubros.find((r) => r.clave === rubro) ?? null;
  const total = leerMonto(totalTexto);
  const completo =
    elegido !== null && nombre.trim() !== "" && /^\d{4}-\d{2}-\d{2}$/.test(fecha) && total != null && total > 0 && !quien.problema;
  const duplicado = completo ? yaCargado(gastos, { nombre, comprobante: comercio.comprobante, fecha, total: total! }) : null;

  const guardar = () => {
    if (!completo) return;
    if (duplicado && !confirmarDuplicado) {
      setConfirmarDuplicado(true);
      return;
    }
    onGuardar({
      ...gastoDeComercio({ rubro: elegido!.clave, nombre, fecha, total: total!, comprobante: comercio.comprobante }),
      ...quien.valor,
    });
  };

  const crear = (nombreNuevo: string, icono: string) => {
    const lista = agregarRubro(rubros, nombreNuevo, icono);
    if (!lista) return;
    const nuevo = lista.find((r) => !rubros.some((x) => x.clave === r.clave))!;
    onCambiarRubros(lista);
    setRubro(nuevo.clave);
    setCreando(false);
  };

  const sugerido = nombreSugerido(comercio);
  const claseChip = (activo: boolean) =>
    `shrink-0 rounded-full min-h-11 px-4 text-sm font-semibold border ${activo ? "bg-tinta text-white border-tinta" : "bg-papel text-tinta border-linea"}`;

  return (
    <div>
      <h2 className="text-lg font-bold text-tinta mb-3">Revisá el gasto</h2>
      <div className="flex items-end gap-3">
        <span aria-hidden="true" className="w-12 h-12 rounded-xl grid place-items-center bg-papel-hundido text-2xl shrink-0">
          {elegido?.icono ?? "🧾"}
        </span>
        <label className="grid gap-1 text-sm text-tinta-media flex-1 min-w-0">
          Comercio
          <input value={nombre} maxLength={60} onChange={(e) => setNombre(e.target.value)} className="campo w-full scroll-mb-40" placeholder="¿Dónde compraste?" />
        </label>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm text-tinta-media">
          Total
          <CampoMonto valor={totalTexto} onCambiar={setTotalTexto} className="campo numero !text-2xl font-extrabold scroll-mb-40" />
        </label>
        <label className="grid gap-1 text-sm text-tinta-media">
          Fecha
          <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className="campo" />
        </label>
      </div>

      <p className="mt-3 text-sm text-tinta-media" id="rubro-del-comercio">
        {elegido ? "Rubro" : "Elegí el rubro"}
      </p>
      {/* Con uno propuesto alcanza una fila; si hay que elegir, se ven todos. */}
      <div role="group" aria-labelledby="rubro-del-comercio" className={`mt-1 flex gap-2 pb-1 ${propuesto ? "overflow-x-auto" : "flex-wrap"}`}>
        {chips.map((r) => (
          <button
            key={r.clave}
            type="button"
            aria-pressed={rubro === r.clave}
            onClick={() => {
              setRubro(r.clave);
              setCreando(false);
            }}
            className={claseChip(rubro === r.clave)}
          >
            <span aria-hidden="true">{r.icono} </span>
            {r.nombre}
          </button>
        ))}
        <button type="button" aria-expanded={creando} onClick={() => setCreando((v) => !v)} className={`${claseChip(false)} !text-marca`}>
          + Rubro nuevo
        </button>
      </div>

      {paraAgregar && (
        <button
          type="button"
          onClick={() => {
            onCambiarRubros(volverAAgregar(rubros, paraAgregar));
            setRubro(paraAgregar.clave);
          }}
          className="mt-2 rounded-2xl bg-marca-tenue text-marca font-bold min-h-11 px-4 text-sm"
        >
          <span aria-hidden="true">{paraAgregar.icono} </span>Agregar {paraAgregar.nombre}
        </button>
      )}

      {creando &&
        (rubros.length >= MAXIMO_RUBROS ? (
          <p className="mt-3 text-sm text-tinta-media">Llegaste a {MAXIMO_RUBROS} rubros: elegí uno de los que tenés.</p>
        ) : (
          <div className="mt-3 rounded-2xl bg-papel-hundido p-3">
            <EditarRubro
              rubro={{ nombre: problemaDelNombre(sugerido, rubros, rubrosDelSuper) ? "" : sugerido, icono: ICONO_NUEVO }}
              etiqueta="Nombre del rubro"
              textoGuardar="Crear rubro"
              problema={(n) => problemaDelNombre(n, rubros, rubrosDelSuper)}
              onGuardar={crear}
              onCancelar={() => setCreando(false)}
            />
          </div>
        ))}

      {quien.valor && (
        <div className="mt-3 grid gap-3">
          <QuienPago miembros={quien.miembros} valor={quien.valor} onCambiar={quien.setValor} problema={quien.problema} />
        </div>
      )}

      {duplicado && confirmarDuplicado && (
        <p role="alert" className="mt-3 rounded-2xl bg-alerta-tenue text-tinta text-sm p-3">
          Este gasto ya está cargado (del {duplicado.fecha.split("-").reverse().join("/")}). Tocá “Guardar igual” solo si es otra compra.
        </p>
      )}

      {/* Solo "Guardar" queda fijo, por encima de la barra del celular: con los tres botones tapaba los rubros. */}
      <div className="sticky bottom-[calc(72px+env(safe-area-inset-bottom))] sm:bottom-2 z-10 mt-4 -mx-2 px-2 py-2 bg-papel">
        <button type="button" disabled={!completo} onClick={guardar} className="w-full sm:w-auto fondo-marca text-white font-bold rounded-2xl min-h-12 px-5 disabled:opacity-50">
          {duplicado && confirmarDuplicado ? "Guardar igual" : "Guardar"}
        </button>
      </div>
      <div className="mt-1 flex flex-wrap gap-2">
        <button type="button" onClick={onOtraFoto} className="bg-marca-tenue text-marca font-bold rounded-2xl min-h-12 px-4">
          Sacar otra foto
        </button>
        <button type="button" onClick={onCancelar} className="text-tinta-media font-semibold min-h-12 px-3">
          Cancelar
        </button>
      </div>
    </div>
  );
}
