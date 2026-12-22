import { createContext, useContext, useEffect } from "react";

/* El color del texto sobre el fondo de la pestaña abierta: lo usan las pestañas, que van encima. */
export const ColorDeFitness = createContext<(sobre: string) => void>(() => {});

export function useColorDeFitness(sobre: string): void {
  const poner = useContext(ColorDeFitness);
  useEffect(() => poner(sobre), [poner, sobre]);
}
