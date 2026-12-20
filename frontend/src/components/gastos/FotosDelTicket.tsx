import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/*
  Las fotos recien leidas, para comparar con los renglones (openspec
  confirmar-lectura-del-ticket). Estan solo en memoria: no se guardan.
*/
export default function FotosDelTicket({ fotos, onCerrar }: { fotos: string[]; onCerrar: () => void }) {
  const [ampliada, setAmpliada] = useState<number | null>(null);
  const cerrar = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    cerrar.current?.focus();
  }, []);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [onCerrar]);

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Fotos del ticket" className="fixed inset-0 z-[1500] bg-tinta flex flex-col">
      <div className="flex items-center justify-between gap-3 px-4 py-2 pt-[calc(0.5rem+env(safe-area-inset-top))] text-white">
        <p className="text-sm">Tocá la foto para {ampliada === null ? "agrandarla" : "achicarla"}.</p>
        <button ref={cerrar} type="button" onClick={onCerrar} className="rounded-2xl bg-white/15 border border-white/20 font-bold min-h-11 px-5">
          Cerrar
        </button>
      </div>
      <div className="flex-1 overflow-auto pb-[env(safe-area-inset-bottom)]">
        {fotos.map((foto, i) => (
          <button
            key={i}
            type="button"
            aria-label={`${ampliada === i ? "Achicar" : "Agrandar"} la foto ${i + 1}`}
            aria-pressed={ampliada === i}
            onClick={() => setAmpliada((a) => (a === i ? null : i))}
            className="block mb-3"
            style={{ width: ampliada === i ? "250%" : "100%" }}
          >
            <img src={`data:image/jpeg;base64,${foto}`} alt={`Foto ${i + 1} del ticket`} className="block w-full h-auto" />
          </button>
        ))}
      </div>
    </div>,
    document.body,
  );
}
