import { useState, type FormEvent } from "react";
import { formatearKcal, leerGramos, MOTIVO_GRAMOS, valoresPorGramos } from "../../utils/comidas";
import type { Anotacion, ComidaGuardada } from "../../utils/comidasGuardadas";
import { formatearValor } from "../../utils/nutricion";

/*
  Comidas guardadas (openspec comidas-de-todos-los-dias): un momento entero con
  nombre, que se anota con un toque. Cada parte copia sus valores y sus gramos
  se pueden ajustar antes de confirmar.
*/

const CAMPO = "rounded-xl border border-linea-fuerte bg-papel px-3 py-2 text-base text-tinta";
const FILA = "w-full text-left px-3 py-2.5 min-h-11 hover:bg-marca-tenue transition-colors";

type Props = {
  comidas: ComidaGuardada[];
  onAnotar: (partes: Anotacion[]) => void;
  onRenombrar: (id: string, nombre: string) => void;
  onBorrar: (id: string) => void;
};

export default function ComidasGuardadas({ comidas, onAnotar, onRenombrar, onBorrar }: Props) {
  const [abierta, setAbierta] = useState<string | null>(null);
  if (comidas.length === 0) return null;
  const elegida = comidas.find((c) => c.id === abierta);
  return (
    <div>
      <h3 className="text-xs font-bold text-tinta-suave mb-1">Tus comidas guardadas</h3>
      {elegida ? (
        <Editor
          key={elegida.id}
          comida={elegida}
          onCerrar={() => setAbierta(null)}
          onAnotar={onAnotar}
          onRenombrar={(nombre) => onRenombrar(elegida.id, nombre)}
          onBorrar={() => {
            onBorrar(elegida.id);
            setAbierta(null);
          }}
        />
      ) : (
        <div className="rounded-2xl border border-linea divide-y divide-linea overflow-hidden">
          {comidas.map((c) => (
            <button key={c.id} type="button" className={FILA} onClick={() => setAbierta(c.id)}>
              <span className="block text-sm text-tinta break-words">{c.nombre}</span>
              <span className="block text-xs text-tinta-suave">{c.partes.length === 1 ? "1 parte" : `${c.partes.length} partes`}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

type EditorProps = {
  comida: ComidaGuardada;
  onCerrar: () => void;
  onAnotar: (partes: Anotacion[]) => void;
  onRenombrar: (nombre: string) => void;
  onBorrar: () => void;
};

function Editor({ comida, onCerrar, onAnotar, onRenombrar, onBorrar }: EditorProps) {
  const [gramos, setGramos] = useState<Record<string, string>>(() => Object.fromEntries(comida.partes.map((p) => [p.id, String(p.gramos)])));
  const [sacadas, setSacadas] = useState<Set<string>>(new Set());
  const [nombre, setNombre] = useState(comida.nombre);
  const [renombrando, setRenombrando] = useState(false);
  const [borrando, setBorrando] = useState(false);

  const vigentes = comida.partes.filter((p) => !sacadas.has(p.id));
  const validas = vigentes.every((p) => leerGramos(gramos[p.id] ?? "") !== null);

  const anotar = () => {
    if (!validas || vigentes.length === 0) return;
    onAnotar(
      vigentes.map((p) => {
        const g = leerGramos(gramos[p.id]) as number;
        // Si se cambian los gramos, "2 bananas" ya no es cierto.
        return { ...p, gramos: g, porcion: g === p.gramos ? p.porcion : undefined };
      }),
    );
  };

  const renombrar = (e: FormEvent) => {
    e.preventDefault();
    if (nombre.trim()) {
      onRenombrar(nombre.trim());
      setRenombrando(false);
    }
  };

  return (
    <div className="rounded-2xl border border-linea p-3 space-y-3">
      <p className="text-base font-bold text-tinta break-words">{comida.nombre}</p>
      <ul className="divide-y divide-linea">
        {vigentes.map((p) => {
          const texto = gramos[p.id] ?? "";
          const g = leerGramos(texto);
          const v = g ? valoresPorGramos(p.por100, g) : null;
          return (
            <li key={p.id} className="py-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-tinta break-words">{p.nombre}</p>
                  {v && (
                    <p className="text-xs text-tinta-suave numero">
                      {formatearKcal(v.kcal)} kcal · {formatearValor(v.proteinas)} g de proteína
                    </p>
                  )}
                </div>
                <label className="shrink-0 flex items-center gap-1 text-sm text-tinta-media">
                  <input
                    value={texto}
                    onChange={(e) => setGramos({ ...gramos, [p.id]: e.target.value })}
                    inputMode="numeric"
                    aria-label={`Gramos de ${p.nombre}`}
                    className={`${CAMPO} w-20 text-right`}
                  />
                  g
                </label>
              </div>
              {texto !== "" && !g && (
                <p role="alert" className="text-xs text-alerta mt-1">
                  {MOTIVO_GRAMOS}
                </p>
              )}
              <button
                type="button"
                onClick={() => setSacadas(new Set([...sacadas, p.id]))}
                aria-label={`Sacar ${p.nombre}`}
                className="text-xs text-tinta-suave underline underline-offset-2 py-1.5"
              >
                Sacar
              </button>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={anotar}
          disabled={!validas || vigentes.length === 0}
          className="rounded-xl fondo-marca text-white text-sm font-bold px-5 py-2.5 min-h-11 disabled:opacity-50"
        >
          Anotar todo
        </button>
        <button type="button" onClick={onCerrar} className="rounded-xl border border-linea-fuerte text-sm font-bold text-tinta px-4 py-2.5 min-h-11">
          Volver
        </button>
      </div>
      {renombrando ? (
        <form onSubmit={renombrar} className="flex gap-2" aria-label="Renombrar la comida">
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} aria-label="Nombre de la comida" maxLength={60} className={`${CAMPO} min-w-0 flex-1`} />
          <button type="submit" className="shrink-0 rounded-xl border border-linea-fuerte text-sm font-bold text-tinta px-4 min-h-11">
            Guardar nombre
          </button>
        </form>
      ) : borrando ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-tinta">¿Borrás esta comida guardada?</p>
          <button type="button" onClick={onBorrar} className="rounded-xl bg-alerta text-white text-sm font-bold px-4 py-2 min-h-11">
            Sí, borrar
          </button>
          <button type="button" onClick={() => setBorrando(false)} className="text-sm font-bold text-tinta underline underline-offset-2 py-1">
            Cancelar
          </button>
        </div>
      ) : (
        <div className="flex gap-4">
          <button type="button" onClick={() => setRenombrando(true)} className="text-xs text-tinta-suave underline underline-offset-2 py-1.5">
            Cambiar el nombre
          </button>
          <button type="button" onClick={() => setBorrando(true)} className="text-xs text-tinta-suave underline underline-offset-2 py-1.5">
            Borrar esta comida
          </button>
        </div>
      )}
    </div>
  );
}

/** "Guardar como comida" de un momento: pide el nombre y la suma a la lista. */
export function GuardarComida({ sugerido, onGuardar }: { sugerido: string; onGuardar: (nombre: string) => string | null }) {
  const [abierto, setAbierto] = useState(false);
  const [nombre, setNombre] = useState("");
  const [motivo, setMotivo] = useState<string | null>(null);
  if (!abierto) {
    return (
      <button
        type="button"
        onClick={() => {
          setNombre(sugerido);
          setAbierto(true);
        }}
        className="text-xs text-tinta-suave underline underline-offset-2 py-1.5"
      >
        Guardar como comida
      </button>
    );
  }
  return (
    <form
      aria-label="Guardar como comida"
      onSubmit={(e) => {
        e.preventDefault();
        const m = onGuardar(nombre);
        setMotivo(m);
        if (!m) setAbierto(false);
      }}
      className="space-y-1"
    >
      <div className="flex gap-2">
        <input value={nombre} onChange={(e) => setNombre(e.target.value)} aria-label="Nombre de la comida" maxLength={60} className={`${CAMPO} min-w-0 flex-1`} />
        <button type="submit" className="shrink-0 rounded-xl border border-linea-fuerte text-sm font-bold text-tinta px-4 min-h-11">
          Guardar
        </button>
      </div>
      {motivo && (
        <p role="alert" className="text-xs text-alerta">
          {motivo}
        </p>
      )}
    </form>
  );
}
