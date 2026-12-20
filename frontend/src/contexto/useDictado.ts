import { esApp } from "../utils/plataforma";
import { useCallback, useEffect, useRef, useState } from "react";

/*
  Dictar la lista (openspec dictar-la-lista). Usa el reconocimiento de voz del
  navegador, que es gratis para el sitio: Chrome en Android lo pasa a texto con
  servidores de Google y Safari en iPhone con el dictado de Apple. Firefox no lo
  tiene. Changuito recibe solo el texto.

  - El texto se arma en cada evento recorriendo event.results entero, sin ir
    sumando partes: Safari repite resultados con continuous y asi no se duplican.
  - Con continuous Chrome no corta solo: se termina con el boton, con onend o a
    los SEGUNDOS_DE_SILENCIO sin nada nuevo.
*/

export const SEGUNDOS_DE_SILENCIO = 4;

type ResultadoVoz = { isFinal: boolean; 0: { transcript: string }; length: number };
type EventoVoz = { results: ArrayLike<ResultadoVoz> };
type ErrorVoz = { error: string };

/** Lo que se usa de SpeechRecognition: no esta en los tipos de TypeScript. */
export type Reconocedor = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: EventoVoz) => void) | null;
  onerror: ((e: ErrorVoz) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type ConstructorReconocedor = new () => Reconocedor;

export function constructorDeVoz(): ConstructorReconocedor | null {
  if (typeof window === "undefined" || esApp()) return null;
  const w = window as unknown as { SpeechRecognition?: ConstructorReconocedor; webkitSpeechRecognition?: ConstructorReconocedor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** Lo que se dice de cada error del navegador. "aborted" no se dice: lo corto la app. */
export function mensajeDeError(codigo: string): string | null {
  switch (codigo) {
    case "not-allowed":
      return "Changuito no tiene permiso para usar el micrófono. Dalo desde el candado de la barra de direcciones o en los ajustes del navegador, o escribí la lista.";
    case "service-not-allowed":
      return "El dictado no está disponible acá. Escribí la lista o usá el micrófono del teclado.";
    case "no-speech":
      return "No te escuchamos. Probá de nuevo, más cerca del teléfono.";
    case "network":
      return "Para dictar hace falta internet. Probá de nuevo o escribí la lista.";
    case "audio-capture":
      return "No encontramos un micrófono. Escribí la lista.";
    case "language-not-supported":
      return "Tu navegador no dicta en castellano. Escribí la lista o usá el micrófono del teclado.";
    case "aborted":
      return null;
    default:
      return "No pudimos escuchar. Probá de nuevo o escribí la lista.";
  }
}

/** El texto entendido hasta ahora: todos los resultados, finales y parciales. */
export function textoDeResultados(results: ArrayLike<ResultadoVoz>): string {
  const partes: string[] = [];
  for (let i = 0; i < results.length; i++) {
    const t = results[i]?.[0]?.transcript?.trim();
    if (t) partes.push(t);
  }
  return partes.join(" ").replace(/\s+/g, " ").trim();
}

export type EstadoDictado = "quieto" | "escuchando";

export function useDictado(alTerminar: (texto: string) => void) {
  const Constructor = constructorDeVoz();
  const disponible = Constructor !== null;
  const [estado, setEstado] = useState<EstadoDictado>("quieto");
  const [parcial, setParcial] = useState("");
  const [error, setError] = useState<string | null>(null);
  const reconocedor = useRef<Reconocedor | null>(null);
  const texto = useRef("");
  const silencio = useRef<ReturnType<typeof setTimeout> | null>(null);
  const alTerminarActual = useRef(alTerminar);
  useEffect(() => {
    alTerminarActual.current = alTerminar;
  }, [alTerminar]);

  const limpiarSilencio = () => {
    if (silencio.current) clearTimeout(silencio.current);
    silencio.current = null;
  };

  const terminar = useCallback(() => {
    limpiarSilencio();
    reconocedor.current?.stop();
  }, []);

  const esperarSilencio = useCallback(() => {
    limpiarSilencio();
    silencio.current = setTimeout(() => reconocedor.current?.stop(), SEGUNDOS_DE_SILENCIO * 1000);
  }, []);

  const empezar = useCallback(() => {
    if (!Constructor || reconocedor.current) return;
    setError(null);
    setParcial("");
    texto.current = "";
    let r: Reconocedor;
    try {
      r = new Constructor();
    } catch {
      setError(mensajeDeError("service-not-allowed"));
      return;
    }
    r.lang = "es-AR";
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = 1;
    r.onresult = (e) => {
      texto.current = textoDeResultados(e.results);
      setParcial(texto.current);
      esperarSilencio();
    };
    r.onerror = (e) => {
      const mensaje = mensajeDeError(e.error);
      if (mensaje) setError(mensaje);
    };
    r.onend = () => {
      limpiarSilencio();
      reconocedor.current = null;
      setEstado("quieto");
      const dicho = texto.current;
      texto.current = "";
      setParcial("");
      if (dicho) alTerminarActual.current(dicho);
    };
    reconocedor.current = r;
    try {
      r.start();
      setEstado("escuchando");
      esperarSilencio();
    } catch {
      reconocedor.current = null;
      setError(mensajeDeError("service-not-allowed"));
    }
  }, [Constructor, esperarSilencio]);

  // Al salir de la pagina no queda el microfono abierto.
  useEffect(
    () => () => {
      limpiarSilencio();
      const r = reconocedor.current;
      if (r) {
        r.onend = null;
        r.abort();
      }
    },
    []
  );

  return { disponible, estado, parcial, error, empezar, terminar };
}
