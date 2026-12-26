import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router";
import { ContextoAnotador, type Aviso } from "../contexto/anotador";
import { useLista } from "../contexto/lista";
import Dictado from "./compra/Dictado";
import CorregirGasto from "./CorregirGasto";
import { useAnotar } from "./compra/useAnotar";

export default function ProveedorAnotador({ children }: { children: ReactNode }) {
  const [dictando, setDictando] = useState(false);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [corrigiendo, setCorrigiendo] = useState<string | null>(null);
  const { anotar, anotando } = useAnotar(setAviso);
  const { pathname } = useLocation();
  const navegar = useNavigate();
  // Con la lista armada, Mi compra tiene abajo su boton fijo: el aviso va arriba de el.
  const hayLista = useLista().lista.length > 0;
  const conPie = pathname === "/lista" && hayLista;

  useEffect(() => {
    if (!aviso) return;
    const espera = setTimeout(() => setAviso(null), 8000);
    return () => clearTimeout(espera);
  }, [aviso]);

  const dictar = useCallback(() => setDictando(true), []);
  const cerrar = useCallback(() => setDictando(false), []);
  const dicho = useCallback((texto: string) => void anotar(texto, true), [anotar]);
  const valor = useMemo(() => ({ dictar, anotar, anotando, avisar: setAviso, corregir: setCorrigiendo }), [dictar, anotar, anotando]);

  const boton = "min-h-11 shrink-0 px-1 text-sm font-bold underline underline-offset-2";
  return (
    <ContextoAnotador.Provider value={valor}>
      {children}
      {dictando && (
        <Dictado
          onDicho={dicho}
          onCerrar={cerrar}
          onEscribir={() => {
            cerrar();
            navegar("/lista?buscar=", { state: pathname === "/lista" ? { desdeMiCompra: true } : undefined });
          }}
        />
      )}
      {corrigiendo && <CorregirGasto id={corrigiendo} onCerrar={() => setCorrigiendo(null)} />}
      {aviso && (
        <div
          role="status"
          className={`fixed inset-x-3 ${conPie ? "bottom-[calc(150px+env(safe-area-inset-bottom))]" : "bottom-[calc(96px+env(safe-area-inset-bottom))]"} z-[1400] flex items-center justify-between gap-3 rounded-2xl bg-tinta px-4 py-3 text-white shadow-flotante sm:left-auto sm:right-6 sm:bottom-6 sm:w-96`}
        >
          <span className="text-sm">{aviso.texto}</span>
          {aviso.accion && (
            <button
              type="button"
              className={boton}
              onClick={() => {
                aviso.accion?.hacer();
                setAviso(null);
              }}
            >
              {aviso.accion.texto}
            </button>
          )}
          {aviso.deshacer && (
            <button
              type="button"
              className={boton}
              onClick={() => {
                aviso.deshacer?.();
                setAviso(null);
              }}
            >
              Deshacer
            </button>
          )}
        </div>
      )}
    </ContextoAnotador.Provider>
  );
}
