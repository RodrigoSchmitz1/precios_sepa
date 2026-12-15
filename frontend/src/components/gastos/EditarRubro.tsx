import { useState } from "react";
import { ICONOS_RUBRO, ICONO_NUEVO, MAXIMO_NOMBRE, type RubroNoSuper } from "../../utils/rubrosNoSuper";

/*
  El editor de un rubro: nombre e icono. Lo usan Tus rubros para renombrar y la
  tarjeta de un ticket de otro comercio para crear uno (tickets-de-otros-comercios).
*/
export function SelectorIcono({ valor, onCambiar }: { valor: string; onCambiar: (icono: string) => void }) {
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

export default function EditarRubro({
  rubro,
  problema,
  onGuardar,
  onCancelar,
  etiqueta = "Nombre",
  textoGuardar = "Guardar",
}: {
  rubro: Pick<RubroNoSuper, "nombre" | "icono">;
  problema: (nombre: string) => string | null;
  onGuardar: (nombre: string, icono: string) => void;
  onCancelar: () => void;
  etiqueta?: string;
  textoGuardar?: string;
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
        {etiqueta}
        <input value={nombre} maxLength={MAXIMO_NOMBRE} onChange={(e) => { setNombre(e.target.value); setError(null); }} className="campo" />
      </label>
      <button type="submit" className="fondo-marca text-white font-bold rounded-2xl min-h-12 px-4">{textoGuardar}</button>
      <button type="button" onClick={onCancelar} className="text-tinta-media font-semibold min-h-12 px-2">Cancelar</button>
      {error && <p role="alert" className="w-full text-sm text-alerta">{error}</p>}
    </form>
  );
}
