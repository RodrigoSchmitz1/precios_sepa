import { useCallback, useEffect, useRef } from "react";
import { useDictado } from "../../contexto/useDictado";
import Hoja from "../Hoja";

/** "Te escucho": lo que va entendiendo, en grande. Tocar de nuevo o el silencio anotan. */
export default function Dictado({
  onDicho,
  onCerrar,
  onEscribir,
  ejemplo = "dos leches, fideos y yerba…",
  queEscribir = "la lista",
}: {
  onDicho: (texto: string) => void;
  onCerrar: () => void;
  onEscribir?: () => void;
  /** Lo que se ve antes de hablar. */
  ejemplo?: string;
  /** Lo que los mensajes de error proponen escribir en lugar de dictar. */
  queEscribir?: string;
}) {
  const dictado = useDictado(
    useCallback(
      (texto: string) => {
        onDicho(texto);
        onCerrar();
      },
      [onDicho, onCerrar],
    ),
  );
  const empezo = useRef(false);
  const { empezar } = dictado;
  // Se abre porque la persona toco el microfono: empieza solo entonces.
  useEffect(() => {
    if (empezo.current) return;
    empezo.current = true;
    empezar();
  }, [empezar]);

  return (
    <Hoja titulo={dictado.estado === "escuchando" ? "Te escucho" : "Dictar"} onCerrar={onCerrar}>
      <p aria-live="polite" className="my-3 min-h-28 text-center text-[29px] font-extrabold leading-tight tracking-[-0.035em] text-balance">
        {dictado.parcial || ejemplo}
      </p>
      {dictado.error && (
        <p role="alert" className="mb-3 text-sm text-aviso">
          {dictado.error.replace("la lista", queEscribir)}
        </p>
      )}
      <button
        type="button"
        onClick={dictado.estado === "escuchando" ? dictado.terminar : dictado.empezar}
        className="w-full min-h-14 rounded-2xl fondo-marca text-base font-extrabold text-white"
      >
        {dictado.estado === "escuchando" ? "Listo" : "Probar de nuevo"}
      </button>
      {dictado.error && onEscribir && (
        <button type="button" onClick={onEscribir} className="mt-2 w-full min-h-12 text-base font-bold underline underline-offset-2">
          Escribir lo que falta
        </button>
      )}
    </Hoja>
  );
}
