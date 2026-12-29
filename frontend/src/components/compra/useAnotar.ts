import { startTransition, useCallback, useState } from "react";
import { interpretarLista } from "../../api/client";
import { useLista } from "../../contexto/lista";
import { anotacionDeRenglones, cuantosEntran, seLeeComoDictado } from "../../utils/dictado";
import { listarConY } from "../../utils/texto";
import type { Aviso } from "../../contexto/anotador";


/** Anota lo dictado o pegado (openspec dictar-la-lista): directo, con "Deshacer". */
export function useAnotar(avisar: (a: Aviso) => void) {
  const { lista, sumar, reemplazar } = useLista();
  const [anotando, setAnotando] = useState(false);
  const anotar = useCallback(
    async (dicho: string, dictado: boolean): Promise<boolean> => {
      const limpio = dicho.trim();
      if (!limpio) return false;
      setAnotando(true);
      try {
        const renglones = await interpretarLista(limpio, { dictado: dictado || seLeeComoDictado(limpio) });
        const { items, noEncontrados } = anotacionDeRenglones(renglones);
        const { nuevos, afuera } = cuantosEntran(lista, items);
        // Varios renglones nuevos de golpe: el navegador reparte el dibujo en varios cuadros.
        if (items.length > 0) startTransition(() => sumar(items));
        const partes = [];
        if (nuevos > 0) partes.push(`Anotamos ${nuevos === 1 ? "1 cosa" : `${nuevos} cosas`}.`);
        if (afuera > 0) partes.push(`Tu lista llegó a 50 productos: ${afuera === 1 ? "1 quedó afuera" : `${afuera} quedaron afuera`}.`);
        if (noEncontrados.length > 0) partes.push(`No encontramos: ${listarConY(noEncontrados.map((t) => `“${t}”`))}.`);
        avisar({ texto: partes.join(" ") || "Eso ya estaba en tu lista.", ...(nuevos > 0 ? { deshacer: () => reemplazar(lista) } : {}) });
        return true;
      } catch {
        avisar({ texto: "No pudimos anotar la lista. Probá de nuevo." });
        return false;
      } finally {
        setAnotando(false);
      }
    },
    [lista, sumar, reemplazar, avisar],
  );
  return { anotar, anotando };
}
