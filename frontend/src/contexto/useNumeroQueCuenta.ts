import { useEffect, useRef, useState } from "react";
import { useMovimientoReducido } from "./useMovimientoReducido";

/*
  Un numero que sube (o baja) contando hasta su valor nuevo, como las calorias
  del dia al anotar una comida (600 ms, o los que pida quien lo usa). La primera vez que se muestra ya esta en su
  valor final: solo se anima lo que cambia mientras mirás la pantalla. Con
  "reducir movimiento" del sistema, salta directo al valor.
*/
const DURACION_MS = 600;

export function useNumeroQueCuenta(valor: number, duracionMs = DURACION_MS): number {
  const reducido = useMovimientoReducido();
  const [mostrado, setMostrado] = useState(valor);
  const actual = useRef(valor);

  useEffect(() => {
    const desde = actual.current;
    if (reducido || desde === valor || typeof requestAnimationFrame !== "function") {
      actual.current = valor;
      setMostrado(valor);
      return;
    }
    let cuadro = 0;
    const inicio = performance.now();
    const paso = (ahora: number) => {
      const t = Math.min((ahora - inicio) / duracionMs, 1);
      const suave = 1 - Math.pow(1 - t, 3);
      const n = desde + (valor - desde) * suave;
      actual.current = n;
      setMostrado(n);
      if (t < 1) cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(cuadro);
  }, [valor, reducido, duracionMs]);

  return mostrado;
}
