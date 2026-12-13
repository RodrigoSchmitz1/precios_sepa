import { useCallback, useEffect, useState, type FormEvent, type KeyboardEvent } from "react";
import { interpretarLista } from "../api/client";
import { useLista } from "../contexto/lista";
import { useDictado } from "../contexto/useDictado";
import { anotacionDeRenglones, cuantosEntran, SEGUNDOS_PARA_DESHACER_ANOTADO, seLeeComoDictado } from "../utils/dictado";
import { listarConY } from "../utils/texto";
import type { ItemLista } from "../types";

/*
  Dictar o escribir lo que falta (openspec dictar-la-lista). Rodrigo lo pidio
  el 05-12-2026: la persona dice "fideos, leche, yerba", queda anotado y ve
  cuanto sale en cada super antes de ir. Lo dicho se anota directo (eligio la
  maqueta 3B), con "Deshacer" un rato, y cada producto se cambia en la lista.

  Reemplaza a "Pegar una lista de WhatsApp": pegar en el campo hace lo mismo.
  Sin reconocimiento de voz en el navegador queda el campo, y el microfono del
  teclado escribe en el.
*/

type Anotado = { cuantas: number; afuera: number; noEncontrados: string[]; previa: ItemLista[] };

function Microfono({ tam }: { tam: number }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0" />
      <path d="M12 18v3" />
    </svg>
  );
}

/** El campo crece con lo escrito: en 414 px entran unos 26 caracteres por renglón. */
function filasDelCampo(texto: string): number {
  const renglones = texto.split("\n").reduce((suma, r) => suma + Math.max(1, Math.ceil(r.length / 26)), 0);
  return Math.min(Math.max(renglones, 1), 5);
}

function DictarLista({ compacta = false }: { compacta?: boolean }) {
  const { lista, sumar, reemplazar } = useLista();
  const [texto, setTexto] = useState("");
  const [anotando, setAnotando] = useState(false);
  const [fallo, setFallo] = useState(false);
  const [anotado, setAnotado] = useState<Anotado | null>(null);

  const anotar = useCallback(
    async (dicho: string, dictado: boolean) => {
      const limpio = dicho.trim();
      if (!limpio) return;
      setAnotando(true);
      setFallo(false);
      try {
        const renglones = await interpretarLista(limpio, { dictado: dictado || seLeeComoDictado(limpio) });
        const { items, noEncontrados } = anotacionDeRenglones(renglones);
        const { nuevos, afuera } = cuantosEntran(lista, items);
        if (items.length > 0) sumar(items);
        setAnotado({ cuantas: nuevos, afuera, noEncontrados, previa: lista });
        // Lo que no se encontro queda en el campo para escribirlo de otra forma.
        setTexto(noEncontrados.join(", "));
      } catch {
        setFallo(true);
        setTexto(limpio);
      } finally {
        setAnotando(false);
      }
    },
    [lista, sumar]
  );

  const dictado = useDictado(useCallback((dicho: string) => void anotar(dicho, true), [anotar]));
  const escuchando = dictado.estado === "escuchando";

  // "Deshacer" se ofrece un rato; lo que no se encontro sigue a la vista.
  const conDeshacer = anotado !== null && anotado.cuantas > 0;
  useEffect(() => {
    if (!conDeshacer) return;
    const espera = setTimeout(
      () => setAnotado((a) => (a && a.noEncontrados.length > 0 ? { ...a, cuantas: 0 } : null)),
      SEGUNDOS_PARA_DESHACER_ANOTADO * 1000
    );
    return () => clearTimeout(espera);
  }, [conDeshacer, anotado?.previa]);

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    void anotar(texto, false);
  };
  // Enter anota; Shift+Enter hace otro renglon (para pegar o escribir una lista larga).
  const alTeclear = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void anotar(texto, false);
    }
  };
  const deshacer = () => {
    if (!anotado) return;
    reemplazar(anotado.previa);
    setAnotado(null);
  };

  const botonMicrofono = dictado.disponible && (
    <button
      type="button"
      onClick={escuchando ? dictado.terminar : dictado.empezar}
      disabled={anotando}
      aria-pressed={escuchando}
      aria-label={escuchando ? "Terminar de dictar" : compacta ? "Dictar más" : "Dictar la lista"}
      className={[
        "shrink-0 grid place-items-center rounded-full text-white transition-colors disabled:opacity-50",
        escuchando ? "bg-alerta animate-pulse" : "fondo-marca",
        compacta ? "w-12 h-12" : "w-22 h-22 shadow-flotante",
      ].join(" ")}
    >
      {escuchando ? (
        <svg width={compacta ? 18 : 28} height={compacta ? 18 : 28} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <rect x="6" y="6" width="12" height="12" rx="2" />
        </svg>
      ) : (
        <Microfono tam={compacta ? 22 : 36} />
      )}
    </button>
  );

  const campo = (
    <form onSubmit={enviar} className="w-full min-w-0 flex items-stretch gap-2">
      <label htmlFor="lo-que-falta" className="sr-only">
        Escribí lo que falta
      </label>
      <textarea
        id="lo-que-falta"
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        onKeyDown={alTeclear}
        rows={filasDelCampo(texto)}
        maxLength={2000}
        enterKeyHint="done"
        placeholder={compacta ? "Algo más: pan, café…" : "leche, fideos, yerba…"}
        className="flex-1 min-w-0 resize-none rounded-2xl border border-linea-fuerte bg-papel px-3.5 py-3 text-base text-tinta placeholder:text-tinta-suave focus:outline-none focus:border-tinta"
      />
      <button
        type="submit"
        disabled={anotando || !texto.trim()}
        className="shrink-0 rounded-2xl bg-tinta text-white text-sm font-bold px-4 min-h-12 disabled:opacity-50"
      >
        {anotando ? "Sumando…" : "Sumar"}
      </button>
    </form>
  );

  const avisos = (
    <>
      {escuchando && (
        <div className="w-full">
          <p role="status" className="text-sm font-bold text-alerta">
            Escuchando… tocá para terminar
          </p>
          {dictado.parcial && <p className="mt-2 rounded-2xl bg-lienzo px-4 py-3 text-lg font-semibold text-tinta leading-snug">{dictado.parcial}</p>}
        </div>
      )}
      {dictado.error && (
        <p role="alert" className="w-full text-sm text-aviso">
          {dictado.error}
        </p>
      )}
      {fallo && (
        <p role="alert" className="w-full text-sm text-aviso">
          No pudimos anotar la lista. Probá de nuevo.
        </p>
      )}
      {anotado && anotado.cuantas > 0 && (
        <div role="status" className="w-full rounded-2xl bg-tinta text-white px-4 py-2.5 flex items-center justify-between gap-3">
          <span className="text-sm font-semibold">
            Anotamos {anotado.cuantas === 1 ? "1 cosa" : `${anotado.cuantas} cosas`}
          </span>
          <button type="button" onClick={deshacer} className="shrink-0 text-sm font-bold text-sobre-oscuro-barato underline underline-offset-2 min-h-11 px-1">
            Deshacer
          </button>
        </div>
      )}
      {anotado && anotado.afuera > 0 && (
        <p className="w-full text-sm text-aviso">
          Tu lista llegó a 50 productos: {anotado.afuera === 1 ? "1 quedó afuera" : `${anotado.afuera} quedaron afuera`}.
        </p>
      )}
      {anotado && anotado.noEncontrados.length > 0 && (
        <p className="w-full text-sm text-aviso">
          No encontramos: {listarConY(anotado.noEncontrados.map((t) => `“${t}”`))}. Escribilo de otra forma y tocá Sumar.
        </p>
      )}
    </>
  );

  if (compacta) {
    return (
      <section aria-labelledby="titulo-dictar" className="tarjeta p-4 mb-6">
        <h2 id="titulo-dictar" className="text-base font-bold text-tinta mb-3">
          ¿Te falta algo más?
        </h2>
        <div className="flex items-center gap-2">
          {botonMicrofono}
          {campo}
        </div>
        <div className="mt-3 flex flex-col gap-2 empty:hidden">{avisos}</div>
      </section>
    );
  }

  return (
    <section aria-labelledby="titulo-dictar" className="tarjeta p-5 sm:p-6 mb-6 flex flex-col items-center gap-3 text-center">
      {botonMicrofono}
      <h2 id="titulo-dictar" className="text-lg font-bold text-tinta">
        {dictado.disponible ? "Tocá y decí lo que falta" : "Escribí lo que falta"}
      </h2>
      <p className="text-sm text-tinta-media leading-relaxed">
        Por ejemplo: “dos leches, fideos, yerba y papel higiénico”. Lo anotamos y te decimos cuánto sale en cada súper.
      </p>
      {avisos}
      {dictado.disponible && (
        <div className="w-full flex items-center gap-2" aria-hidden="true">
          <span className="flex-1 h-px bg-linea" />
          <span className="text-xs text-tinta-suave">o escribilo</span>
          <span className="flex-1 h-px bg-linea" />
        </div>
      )}
      {campo}
      {!dictado.disponible && (
        <p className="w-full text-left text-xs text-tinta-media leading-relaxed">
          Este navegador no deja dictar acá. Podés usar el micrófono de tu teclado: tocá el cuadro y después el micrófono, al lado de la barra
          espaciadora. También podés pegar una lista de WhatsApp.
        </p>
      )}
    </section>
  );
}

export default DictarLista;
