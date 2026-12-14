import { useEffect, useState } from "react";
import { useAlVerse } from "../../contexto/useAlVerse";
import { formatearPesos } from "../../utils/formato";

/** Menos de 900 ms (spec paneles-personales). */
export const DURACION_CIFRA_MS = 800;

/*
  La cifra grande, que cuenta desde cero la primera vez que se ve. Mientras
  cuenta, el lector de pantalla lee el valor final y no los intermedios.
*/
export default function CifraAnimada({ valor, clave, formato = formatearPesos }: { valor: number; clave: string; formato?: (n: number) => string }) {
  const { ref, animar, visible } = useAlVerse(clave);
  const [avance, setAvance] = useState(0);

  useEffect(() => {
    if (!animar || !visible) return;
    let cuadro = 0;
    let inicio: number | null = null;
    const paso = (ahora: number) => {
      inicio ??= ahora;
      const fraccion = Math.min(1, (ahora - inicio) / DURACION_CIFRA_MS);
      setAvance(fraccion);
      if (fraccion < 1) cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(cuadro);
  }, [animar, visible]);

  const contando = animar && avance < 1;
  return (
    <span ref={ref}>
      {contando ? (
        <>
          <span aria-hidden="true">{formato(Math.round(valor * (1 - (1 - avance) ** 3)))}</span>
          <span className="sr-only">{formato(valor)}</span>
        </>
      ) : (
        formato(valor)
      )}
    </span>
  );
}
