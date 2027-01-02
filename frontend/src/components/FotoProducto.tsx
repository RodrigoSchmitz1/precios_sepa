import { useState } from "react";
import { iconoDeGondola } from "../utils/iconoDeGondola";
import { urlFoto } from "../utils/urlFoto";
import Icono from "./Icono";

/*
  La foto de un producto por su codigo de barras (openspec diseno-v2). La sirve
  la API desde los catálogos de los súper; se carga cuando entra en pantalla y tiene el
  tamano reservado, asi la fila no salta. Si no hay foto, en el mismo lugar el
  icono de su gondola (openspec fotos-sin-fallas).
*/
type Props = { idProducto: string | null; tam?: number; icono?: string; categoria?: string | null };

export default function FotoProducto({ idProducto, tam = 48, icono, categoria }: Props) {
  const [fallo, setFallo] = useState<string | null>(null);
  const estilo = { width: tam, height: tam };
  if (!idProducto || fallo === idProducto) {
    return (
      <span aria-hidden="true" className="shrink-0 grid place-items-center rounded-xl bg-papel-hundido text-xl text-tinta-suave" style={estilo}>
        {icono ?? <Icono de={iconoDeGondola(categoria)} tam={Math.round(tam * 0.5)} />}
      </span>
    );
  }
  return (
    <img
      src={urlFoto(idProducto)}
      alt=""
      loading="lazy"
      decoding="async"
      width={tam}
      height={tam}
      onError={() => setFallo(idProducto)}
      className="shrink-0 rounded-xl border border-linea bg-papel object-contain"
      style={estilo}
    />
  );
}
