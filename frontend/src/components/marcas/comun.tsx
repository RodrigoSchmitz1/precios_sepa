/* Lo que comparten las pantallas de la Comunidad real (openspec comunidad-con-marcas-reales). */
/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useState } from "react";
import { Check, Plus } from "lucide-react";
import type { Marca } from "../../api/marcas";
import { colorDeRespaldo, pintura } from "../../utils/colorDeMarca";
import { useFigurita, type Figurita } from "../../utils/figurita";
import { formatearPesos } from "../../utils/formato";
import { hoyEnArgentina } from "../../utils/gastos";
import { MAXIMO_SEGUIDAS, alternarSeguida, useMisMarcas } from "../../utils/misMarcas";
import { animar, SALE } from "../comunidad/movimiento";
import Icono from "../Icono";

export type Acciones = {
  ir: (a: string, desde: HTMLElement) => void;
  decir: (texto: string) => void;
};
export const ContextoAcciones = createContext<Acciones>({ ir: () => {}, decir: () => {} });
export const useAcciones = () => useContext(ContextoAcciones);

export const precio = (n: number) => formatearPesos(n);
export const km = (n: number) => `${n.toFixed(1).replace(".", ",")} km`;

/** true desde que el elemento esta por verse, y false cuando se va: sus fotos dejan la cola. */
export function useEnVista() {
  const [visto, setVisto] = useState(() => typeof IntersectionObserver === "undefined");
  const ref = useCallback((el: Element | null) => {
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observador = new IntersectionObserver((e) => setVisto(e.some((x) => x.isIntersecting)), { rootMargin: "300px" });
    observador.observe(el);
    return () => observador.disconnect();
  }, []);
  return { ref, visto };
}

/** La foto de un producto y el color que sale de ella; mientras tanto, un color fijo de la marca. */
export function useFotoDeMarca(idMarca: string, idProducto: string | null, pedir: boolean) {
  const figurita = useFigurita(pedir ? idProducto : null, false, "marca");
  const foto = pedir && figurita !== "sin-foto" ? figurita : undefined;
  return { foto, estilo: estiloDe(idMarca, foto) };
}

export function estiloDe(idMarca: string, foto?: Figurita): React.CSSProperties {
  const color = (foto !== "sin-foto" && foto?.color) || colorDeRespaldo(idMarca);
  const p = pintura(color);
  return { "--c": p.c, "--luz": p.luz, "--t": p.t } as React.CSSProperties;
}

export function Imagen({ foto, className }: { foto: Figurita | undefined; className?: string }) {
  if (!foto || foto === "sin-foto") return null;
  // Sin recorte (el navegador no puede, o la foto no se deja): entera, con las puntas redondeadas.
  const clases = [className, !foto.recortada && "entera"].filter(Boolean).join(" ");
  return <img src={foto.src} width={foto.ancho} height={foto.alto} alt="" className={clases || undefined} />;
}

/** La foto de un producto suelta, para listas y montones. */
export function Foto({ producto, className }: { producto: string; className?: string }) {
  const { ref, visto } = useEnVista();
  const figurita = useFigurita(visto ? producto : null, false, "marca");
  return (
    <span ref={ref} className={className}>
      <Imagen foto={visto ? figurita : undefined} />
    </span>
  );
}

export const latido = (el: Element) => animar(el, [{ transform: "scale(.8)" }, { transform: "scale(1.12)" }, { transform: "none" }], { duration: 260, easing: SALE });

/** Seguir o dejar de seguir, diciendo lo que paso. */
export function useSeguir(marca: { id: string; nombre: string }) {
  const sigue = useMisMarcas().seguidas.some((s) => s.id === marca.id);
  const { decir } = useAcciones();
  const alternar = () => {
    const r = alternarSeguida(marca, hoyEnArgentina());
    if (r === "tope") decir(`Llegaste al tope de ${MAXIMO_SEGUIDAS} marcas seguidas.`);
    else if (r === "sin-guardar") decir("Este navegador no deja guardar. Probá salir del modo incógnito.");
    else if (r === "agregado") decir(`Vas a ver las ofertas de ${marca.nombre} en Siguiendo.`);
    return r;
  };
  return { sigue, alternar };
}

export function BotonMas({ marca }: { marca: Marca }) {
  const { sigue, alternar } = useSeguir(marca);
  return (
    <button
      type="button"
      className="mas"
      aria-pressed={sigue}
      aria-label={`Seguir a ${marca.nombre}`}
      onClick={(e) => {
        alternar();
        latido(e.currentTarget);
      }}
    >
      <Icono de={sigue ? Check : Plus} />
    </button>
  );
}
