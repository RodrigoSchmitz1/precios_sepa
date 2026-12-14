import { useState } from "react";
import ComoSeCalcula from "../paneles/ComoSeCalcula";
import { CIERRE_POR_DEFECTO, LARGO_NOMBRE_TARJETA, type TarjetaCredito } from "../../utils/tarjetaCredito";

/*
  Tus tarjetas (openspec tarjeta-de-credito): un nombre y el dia de cierre. No se
  pide el numero. Sacar una tarjeta borra sus consumos: se avisa cuantos.
*/

const DIAS = Array.from({ length: 31 }, (_, i) => i + 1);

export function SelectorCierre({ valor, onCambiar, id }: { valor: number; onCambiar: (n: number) => void; id?: string }) {
  return (
    <select id={id} value={valor} onChange={(e) => onCambiar(Number(e.target.value))} className="campo">
      {DIAS.map((d) => (
        <option key={d} value={d}>
          {d}
        </option>
      ))}
    </select>
  );
}

/** Alta de una tarjeta: nombre y cierre (25 si no se elige). */
export function AgregarTarjeta({ onAgregar, onCancelar, primera }: { onAgregar: (nombre: string, cierre: number) => void; onCancelar?: () => void; primera?: boolean }) {
  const [nombre, setNombre] = useState("");
  const [cierre, setCierre] = useState(CIERRE_POR_DEFECTO);
  return (
    <form
      className="grid gap-3 sm:grid-cols-[1fr_auto]"
      onSubmit={(e) => {
        e.preventDefault();
        if (!nombre.trim()) return;
        onAgregar(nombre.trim(), cierre);
        setNombre("");
        setCierre(CIERRE_POR_DEFECTO);
      }}
    >
      <label className="grid gap-1 text-sm text-tinta-media">
        {primera ? "¿Cómo le decís a tu tarjeta?" : "Nombre de la tarjeta"}
        <input value={nombre} maxLength={LARGO_NOMBRE_TARJETA} onChange={(e) => setNombre(e.target.value)} className="campo" placeholder="Visa Galicia" />
      </label>
      <label className="grid gap-1 text-sm text-tinta-media">
        Día de cierre
        <SelectorCierre valor={cierre} onCambiar={setCierre} />
      </label>
      <div className="sm:col-span-2">
        <p className="text-xs text-tinta-media">No te pedimos el número de la tarjeta.</p>
        <ComoSeCalcula>
          <p>El cierre está en tu resumen. Sirve para saber en qué mes pagás cada compra, y todo queda solo en tu teléfono.</p>
        </ComoSeCalcula>
      </div>
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <button type="submit" disabled={!nombre.trim()} className="fondo-marca text-white font-bold rounded-2xl min-h-12 px-5 disabled:opacity-50">
          {primera ? "Agregar mi tarjeta" : "Agregar"}
        </button>
        {onCancelar && (
          <button type="button" onClick={onCancelar} className="text-tinta-media font-semibold min-h-12 px-3">
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}

function FilaTarjeta({
  tarjeta,
  consumos,
  onCambiar,
  onSacar,
}: {
  tarjeta: TarjetaCredito;
  consumos: number;
  onCambiar: (t: TarjetaCredito) => void;
  onSacar: () => void;
}) {
  const [nombre, setNombre] = useState(tarjeta.nombre);
  const [cierre, setCierre] = useState(tarjeta.cierre);
  const [confirmar, setConfirmar] = useState(false);
  const cambio = nombre.trim() !== "" && (nombre.trim() !== tarjeta.nombre || cierre !== tarjeta.cierre);
  return (
    <li className="py-3 border-b border-linea last:border-0">
      <div className="grid gap-2 grid-cols-[1fr_auto]">
        <label className="grid gap-1 text-sm text-tinta-media">
          Nombre
          <input value={nombre} maxLength={LARGO_NOMBRE_TARJETA} onChange={(e) => setNombre(e.target.value)} className="campo" />
        </label>
        <label className="grid gap-1 text-sm text-tinta-media">
          Cierre
          <SelectorCierre valor={cierre} onCambiar={setCierre} />
        </label>
      </div>
      {confirmar ? (
        <div className="mt-2 rounded-2xl bg-papel-hundido p-3 text-sm text-tinta">
          <p>
            ¿Sacar «{tarjeta.nombre}»?
            {consumos > 0 && ` Se ${consumos === 1 ? "borra su consumo" : `borran sus ${consumos} consumos`}.`}
          </p>
          <div className="mt-2 flex gap-2">
            <button type="button" onClick={onSacar} className="text-alerta font-bold min-h-11 px-3">
              Sí, sacar
            </button>
            <button type="button" onClick={() => setConfirmar(false)} className="text-tinta-media font-semibold min-h-11 px-3">
              No
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap gap-2">
          {cambio && (
            <button type="button" onClick={() => onCambiar({ ...tarjeta, nombre: nombre.trim(), cierre })} className="font-bold text-marca min-h-11 px-1">
              Guardar cambios
            </button>
          )}
          <button type="button" onClick={() => setConfirmar(true)} className="text-tinta-media text-sm font-semibold min-h-11 px-1">
            Sacar
          </button>
        </div>
      )}
    </li>
  );
}

/** Las tarjetas, plegadas: se abren para renombrar, cambiar el cierre, sacar o sumar otra. */
export default function TusTarjetas({
  tarjetas,
  consumosPorTarjeta,
  onAgregar,
  onCambiar,
  onSacar,
}: {
  tarjetas: TarjetaCredito[];
  consumosPorTarjeta: Map<string, number>;
  onAgregar: (nombre: string, cierre: number) => void;
  onCambiar: (t: TarjetaCredito) => void;
  onSacar: (id: string) => void;
}) {
  const [agregando, setAgregando] = useState(false);
  return (
    <details className="tarjeta p-4 mb-6">
      <summary className="cursor-pointer font-bold text-tinta min-h-11 flex items-center">
        💳 Tus tarjetas <span className="ml-1 font-normal text-tinta-media">({tarjetas.map((t) => t.nombre).join(", ")})</span>
      </summary>
      <ul className="mt-1">
        {tarjetas.map((t) => (
          <FilaTarjeta key={`${t.id}-${t.nombre}-${t.cierre}`} tarjeta={t} consumos={consumosPorTarjeta.get(t.id) ?? 0} onCambiar={onCambiar} onSacar={() => onSacar(t.id)} />
        ))}
      </ul>
      {agregando ? (
        <div className="mt-3">
          <AgregarTarjeta
            onAgregar={(n, c) => {
              onAgregar(n, c);
              setAgregando(false);
            }}
            onCancelar={() => setAgregando(false)}
          />
        </div>
      ) : (
        <button type="button" onClick={() => setAgregando(true)} className="mt-2 font-bold text-marca min-h-11 px-1">
          + Agregar otra tarjeta
        </button>
      )}
    </details>
  );
}
