import { useState } from "react";
import { CreditCard } from "lucide-react";
import ComoSeCalcula from "../paneles/ComoSeCalcula";
import Icono from "../Icono";
import { proponerEntidad } from "../../utils/tarjetaDePromo";
import { CIERRE_POR_DEFECTO, LARGO_NOMBRE_TARJETA, type TarjetaCredito } from "../../utils/tarjetaCredito";

/*
  Tus tarjetas (openspec tarjeta-de-credito): un nombre, el dia de cierre y, si
  se quiere, el de vencimiento. No se pide el numero. Sacar una tarjeta borra sus consumos: se avisa cuantos.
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

/** Opcional: sin vencimiento, la agenda de Tu mes muestra solo el cierre. */
function SelectorVence({ valor, onCambiar }: { valor: number | undefined; onCambiar: (n: number | undefined) => void }) {
  return (
    <select value={valor ?? ""} onChange={(e) => onCambiar(e.target.value ? Number(e.target.value) : undefined)} className="campo">
      <option value="">Sin cargar</option>
      {DIAS.map((d) => (
        <option key={d} value={d}>
          {d}
        </option>
      ))}
    </select>
  );
}

/** Opcional: el banco de las promos cargadas, para ver su promo del super. */
function SelectorEntidad({ valor, onCambiar, entidades }: { valor: string; onCambiar: (e: string) => void; entidades: string[] }) {
  // El que ya tenia la tarjeta se sigue viendo aunque hoy no tenga promos cargadas.
  const opciones = valor && !entidades.includes(valor) ? [valor, ...entidades] : entidades;
  if (opciones.length === 0) return null;
  return (
    <label className="grid gap-1 text-sm text-tinta-media col-span-full">
      Banco o billetera (opcional)
      <select value={valor} onChange={(e) => onCambiar(e.target.value)} className="campo">
        <option value="">Sin elegir</option>
        {opciones.map((e) => (
          <option key={e} value={e}>
            {e}
          </option>
        ))}
      </select>
    </label>
  );
}

export type AlAgregarTarjeta = (nombre: string, cierre: number, vence?: number, entidad?: string) => void;

/** Alta de una tarjeta: nombre y cierre (25 si no se elige). */
export function AgregarTarjeta({ onAgregar, onCancelar, primera, entidades = [] }: { onAgregar: AlAgregarTarjeta; onCancelar?: () => void; primera?: boolean; entidades?: string[] }) {
  const [nombre, setNombre] = useState("");
  const [cierre, setCierre] = useState(CIERRE_POR_DEFECTO);
  const [vence, setVence] = useState<number>();
  // Mientras la persona no lo toque, el banco sigue al nombre.
  const [elegida, setElegida] = useState<string | null>(null);
  const entidad = elegida ?? proponerEntidad(nombre, entidades) ?? "";
  return (
    <form
      className="grid gap-3 sm:grid-cols-[1fr_auto]"
      onSubmit={(e) => {
        e.preventDefault();
        if (!nombre.trim()) return;
        onAgregar(nombre.trim(), cierre, vence, entidad || undefined);
        setElegida(null);
        setNombre("");
        setCierre(CIERRE_POR_DEFECTO);
        setVence(undefined);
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
      <label className="grid gap-1 text-sm text-tinta-media">
        Día de vencimiento (opcional)
        <SelectorVence valor={vence} onCambiar={setVence} />
      </label>
      <SelectorEntidad valor={entidad} onCambiar={setElegida} entidades={entidades} />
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
  entidades,
  tarjeta,
  consumos,
  onCambiar,
  onSacar,
}: {
  entidades: string[];
  tarjeta: TarjetaCredito;
  consumos: number;
  onCambiar: (t: TarjetaCredito) => void;
  onSacar: () => void;
}) {
  const [nombre, setNombre] = useState(tarjeta.nombre);
  const [cierre, setCierre] = useState(tarjeta.cierre);
  const [vence, setVence] = useState(tarjeta.vence);
  const [confirmar, setConfirmar] = useState(false);
  const [entidad, setEntidad] = useState(tarjeta.entidad ?? "");
  const cambio =
    nombre.trim() !== "" &&
    (nombre.trim() !== tarjeta.nombre || cierre !== tarjeta.cierre || vence !== tarjeta.vence || entidad !== (tarjeta.entidad ?? ""));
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
        <label className="grid gap-1 text-sm text-tinta-media col-span-2">
          Vencimiento
          <SelectorVence valor={vence} onCambiar={setVence} />
        </label>
        <SelectorEntidad valor={entidad} onCambiar={setEntidad} entidades={entidades} />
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
            <button type="button" onClick={() => onCambiar({ ...tarjeta, nombre: nombre.trim(), cierre, vence, entidad: entidad || undefined })} className="font-bold text-marca min-h-11 px-1">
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
  entidades = [],
  tarjetas,
  consumosPorTarjeta,
  onAgregar,
  onCambiar,
  onSacar,
}: {
  entidades?: string[];
  tarjetas: TarjetaCredito[];
  consumosPorTarjeta: Map<string, number>;
  onAgregar: AlAgregarTarjeta;
  onCambiar: (t: TarjetaCredito) => void;
  onSacar: (id: string) => void;
}) {
  const [agregando, setAgregando] = useState(false);
  return (
    <details className="tarjeta p-4 mb-6">
      <summary className="cursor-pointer font-bold text-tinta min-h-11 flex items-center">
        <Icono de={CreditCard} className="mr-2" /> Tus tarjetas <span className="ml-1 font-normal text-tinta-media">({tarjetas.map((t) => t.nombre).join(", ")})</span>
      </summary>
      <ul className="mt-1">
        {tarjetas.map((t) => (
          <FilaTarjeta entidades={entidades} key={`${t.id}-${t.nombre}-${t.cierre}-${t.vence}-${t.entidad}`} tarjeta={t} consumos={consumosPorTarjeta.get(t.id) ?? 0} onCambiar={onCambiar} onSacar={() => onSacar(t.id)} />
        ))}
      </ul>
      {agregando ? (
        <div className="mt-3">
          <AgregarTarjeta
            entidades={entidades}
            onAgregar={(n, c, v, e) => {
              onAgregar(n, c, v, e);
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
