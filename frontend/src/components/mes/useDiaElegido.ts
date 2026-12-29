import { useRef, useState } from "react";

/** El estado del dia elegido y el alto que tenia la lista, para que la pagina no salte. */
export function useDiaElegido() {
  const [elegido, setElegido] = useState<string | null>(null);
  const caja = useRef<HTMLElement>(null);
  const [alto, setAlto] = useState(0);
  const elegir = (fecha: string | null) => {
    const actual = caja.current?.offsetHeight ?? 0;
    setAlto(fecha === null ? 0 : (previo) => Math.max(previo, actual));
    setElegido(fecha);
  };
  return { elegido, elegir, caja, alto };
}
