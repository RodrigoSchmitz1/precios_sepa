import { useEffect, useState } from "react";
import { useAlVerse } from "../../contexto/useAlVerse";
import { useMovimientoReducido } from "../../contexto/useMovimientoReducido";
import { formatearPesos } from "../../utils/formato";

/** Menos de 900 ms (spec paneles-personales). */
export const DURACION_CIFRA_MS = 800;

/*
  La cifra grande, que cuenta desde cero la primera vez que se ve y, al cambiar,
  corre desde el valor anterior. Mientras cuenta, el lector de pantalla lee el
  valor final y no los intermedios.
*/
export default function CifraAnimada({ valor, clave, formato = formatearPesos }: { valor: number; clave: string; formato?: (n: number) => string }) {
  const { ref, animar, visible } = useAlVerse(clave);
  const reducido = useMovimientoReducido();
  const [tramo, setTramo] = useState({ de: 0, a: valor, cambios: 0 });
  // El cuerpo de la cifra sale del texto final: desde un valor mas largo no corre, se saldria de la pantalla.
  if (tramo.a !== valor) setTramo({ de: formato(tramo.a).length > formato(valor).length ? valor : tramo.a, a: valor, cambios: tramo.cambios + 1 });
  const [avance, setAvance] = useState({ cambios: 0, fraccion: 0 });

  const corre = tramo.cambios === 0 ? animar : !reducido && typeof IntersectionObserver !== "undefined";
  const fraccion = avance.cambios === tramo.cambios ? avance.fraccion : 0;

  useEffect(() => {
    if (!corre || !visible) return;
    let cuadro = 0;
    let inicio: number | null = null;
    const paso = (ahora: number) => {
      inicio ??= ahora;
      const hecho = Math.min(1, (ahora - inicio) / DURACION_CIFRA_MS);
      setAvance({ cambios: tramo.cambios, fraccion: hecho });
      if (hecho < 1) cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(cuadro);
  }, [corre, visible, tramo.cambios]);

  const contando = corre && fraccion < 1;
  return (
    <span ref={ref}>
      {contando ? (
        <>
          <span aria-hidden="true">{formato(Math.round(tramo.de + (valor - tramo.de) * (1 - (1 - fraccion) ** 3)))}</span>
          <span className="sr-only">{formato(valor)}</span>
        </>
      ) : (
        formato(valor)
      )}
    </span>
  );
}
