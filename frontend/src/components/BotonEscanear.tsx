import { lazy, Suspense, useState, type ReactNode } from "react";

// El escaner (camara, lector y su .wasm) se descarga recien al tocar el boton.
const Escaner = lazy(() => import("./Escaner"));

/* "Escanear" (openspec app-para-el-usuario): sumar un producto con la camara. */
export default function BotonEscanear({ className = "", icono, onEncontrado }: { className?: string; icono?: ReactNode; onEncontrado?: (id: string) => void }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        // Con `icono` es solo el boton del campo de buscar.
        aria-label={icono ? "Escanear un código" : undefined}
        className={
          icono
            ? className
            : `inline-flex items-center gap-2 rounded-xl border border-linea-fuerte bg-papel px-4 py-2.5 min-h-11 text-sm font-bold text-tinta hover:border-marca ${className}`
        }
      >
        {icono ?? (
          <>
            <span aria-hidden="true">📷</span> Escanear
          </>
        )}
      </button>
      {abierto && (
        <Suspense
          fallback={
            <div role="status" className="fixed inset-0 z-[1500] bg-tinta/60 grid place-items-center text-white text-sm">
              Abriendo la cámara…
            </div>
          }
        >
          <Escaner
            onCerrar={() => setAbierto(false)}
            onEncontrado={
              onEncontrado &&
              ((id) => {
                setAbierto(false);
                onEncontrado(id);
              })
            }
          />
        </Suspense>
      )}
    </>
  );
}
