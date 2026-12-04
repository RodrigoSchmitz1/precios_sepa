import { useState } from "react";
import type { Gasto } from "../../types";
import {
  CLAVE_OTROS,
  ICONOS_RUBRO,
  ICONO_NUEVO,
  MAXIMO_NOMBRE,
  MAXIMO_RUBROS,
  agregarRubro,
  gastosDelRubro,
  problemaDelNombre,
  renombrarRubro,
  sacarRubro,
  type RubroNoSuper,
} from "../../utils/rubrosNoSuper";

/*
  Tus rubros (openspec gastos-compartidos): renombrar, elegir el icono, agregar y
  sacar los rubros que no son del super. Sacar uno con gastos pide confirmacion
  y los pasa a "Otros gastos", que queda siempre.
*/
export default function TusRubros({
  rubros,
  gastos,
  rubrosDelSuper,
  onCambiar,
}: {
  rubros: RubroNoSuper[];
  gastos: Gasto[];
  /** Los rubros de los productos (Almacén, Mascotas...): un rubro propio no los repite. */
  rubrosDelSuper: string[];
  /** gastosNuevos solo cuando sacar un rubro movio gastos a "Otros gastos". */
  onCambiar: (lista: RubroNoSuper[], gastosNuevos?: Gasto[]) => void;
}) {
  const [editando, setEditando] = useState<string | null>(null);
  const [sacando, setSacando] = useState<string | null>(null);
  const [nuevoNombre, setNuevoNombre] = useState("");
  const [nuevoIcono, setNuevoIcono] = useState(ICONO_NUEVO);
  const [errorNuevo, setErrorNuevo] = useState<string | null>(null);
  const lleno = rubros.length >= MAXIMO_RUBROS;

  const agregar = () => {
    const problema = problemaDelNombre(nuevoNombre, rubros, rubrosDelSuper);
    if (problema) {
      setErrorNuevo(problema);
      return;
    }
    const lista = agregarRubro(rubros, nuevoNombre, nuevoIcono);
    if (!lista) return;
    onCambiar(lista);
    setNuevoNombre("");
    setErrorNuevo(null);
  };

  return (
    <div>
      <p className="text-sm text-tinta-media mb-3">Los rubros de lo que no es del súper. Cambiarles el nombre no toca tus gastos.</p>
      <ul className="divide-y divide-linea">
        {rubros.map((r) =>
          editando === r.clave ? (
            <li key={r.clave} className="py-2">
              <EditarRubro
                rubro={r}
                problema={(nombre) => problemaDelNombre(nombre, rubros, rubrosDelSuper, r.clave)}
                onGuardar={(nombre, icono) => {
                  onCambiar(renombrarRubro(rubros, r.clave, nombre, icono));
                  setEditando(null);
                }}
                onCancelar={() => setEditando(null)}
              />
            </li>
          ) : (
            <li key={r.clave} className="py-2">
              <div className="flex items-center gap-3 min-h-11">
                <span aria-hidden="true" className="text-lg">{r.icono}</span>
                <span className="flex-1 min-w-0 text-sm text-tinta break-words">{r.nombre}</span>
                <button type="button" onClick={() => { setEditando(r.clave); setSacando(null); }} className="text-marca text-sm font-semibold min-h-11 px-2">
                  Editar<span className="sr-only"> {r.nombre}</span>
                </button>
                {r.clave !== CLAVE_OTROS && (
                  <button type="button" onClick={() => { setSacando(r.clave); setEditando(null); }} className="text-tinta-media text-sm font-semibold min-h-11 px-2">
                    Sacar<span className="sr-only"> {r.nombre}</span>
                  </button>
                )}
              </div>
              {sacando === r.clave && (
                <ConfirmarSacar
                  rubro={r}
                  cuantos={gastosDelRubro(gastos, r.clave)}
                  destino={rubros.find((x) => x.clave === CLAVE_OTROS)?.nombre ?? "Otros gastos"}
                  onSi={() => {
                    const resultado = sacarRubro(rubros, gastos, r.clave);
                    onCambiar(resultado.lista, gastosDelRubro(gastos, r.clave) > 0 ? resultado.gastos : undefined);
                    setSacando(null);
                  }}
                  onNo={() => setSacando(null)}
                />
              )}
            </li>
          ),
        )}
      </ul>

      {lleno ? (
        <p className="mt-3 text-sm text-tinta-media">Llegaste a {MAXIMO_RUBROS} rubros: sacá uno para sumar otro.</p>
      ) : (
        <form
          className="mt-3 flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            agregar();
          }}
        >
          <SelectorIcono valor={nuevoIcono} onCambiar={setNuevoIcono} />
          <label className="grid gap-1 text-sm text-tinta-media flex-1 min-w-40">
            Rubro nuevo
            <input value={nuevoNombre} maxLength={MAXIMO_NOMBRE} onChange={(e) => { setNuevoNombre(e.target.value); setErrorNuevo(null); }} className="campo" placeholder="Gimnasio, colegio…" />
          </label>
          <button type="submit" className="fondo-marca text-white font-bold rounded-2xl min-h-12 px-4">
            Agregar
          </button>
          {errorNuevo && <p role="alert" className="w-full text-sm text-alerta">{errorNuevo}</p>}
        </form>
      )}
    </div>
  );
}

function SelectorIcono({ valor, onCambiar }: { valor: string; onCambiar: (icono: string) => void }) {
  return (
    <label className="grid gap-1 text-sm text-tinta-media">
      Ícono
      <select value={valor} onChange={(e) => onCambiar(e.target.value)} className="campo w-20 text-lg">
        {ICONOS_RUBRO.map((i) => (
          <option key={i} value={i}>{i}</option>
        ))}
      </select>
    </label>
  );
}

function EditarRubro({
  rubro,
  problema,
  onGuardar,
  onCancelar,
}: {
  rubro: RubroNoSuper;
  problema: (nombre: string) => string | null;
  onGuardar: (nombre: string, icono: string) => void;
  onCancelar: () => void;
}) {
  const [nombre, setNombre] = useState(rubro.nombre);
  const [icono, setIcono] = useState(ICONOS_RUBRO.includes(rubro.icono) ? rubro.icono : ICONO_NUEVO);
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        const motivo = problema(nombre);
        if (motivo) {
          setError(motivo);
          return;
        }
        onGuardar(nombre, icono);
      }}
    >
      <SelectorIcono valor={icono} onCambiar={setIcono} />
      <label className="grid gap-1 text-sm text-tinta-media flex-1 min-w-40">
        Nombre
        <input value={nombre} maxLength={MAXIMO_NOMBRE} onChange={(e) => { setNombre(e.target.value); setError(null); }} className="campo" />
      </label>
      <button type="submit" className="fondo-marca text-white font-bold rounded-2xl min-h-12 px-4">Guardar</button>
      <button type="button" onClick={onCancelar} className="text-tinta-media font-semibold min-h-12 px-2">Cancelar</button>
      {error && <p role="alert" className="w-full text-sm text-alerta">{error}</p>}
    </form>
  );
}

function ConfirmarSacar({ rubro, cuantos, destino, onSi, onNo }: { rubro: RubroNoSuper; cuantos: number; destino: string; onSi: () => void; onNo: () => void }) {
  return (
    <div className="mt-1 rounded-2xl bg-papel-hundido p-3 text-sm text-tinta">
      <p>
        ¿Sacar «{rubro.nombre}»?
        {cuantos > 0 && ` ${cuantos === 1 ? "Su gasto pasa" : `Sus ${cuantos} gastos pasan`} a «${destino}», con el mismo monto.`}
      </p>
      <div className="mt-2 flex gap-2">
        <button type="button" onClick={onSi} className="text-alerta font-bold min-h-11 px-3">Sí, sacar</button>
        <button type="button" onClick={onNo} className="text-tinta-media font-semibold min-h-11 px-3">No</button>
      </div>
    </div>
  );
}
