import type { EstadoAyudante } from "../../utils/ayudante/almacen";
import type { Humor } from "../../utils/ayudante/consejos";
import Mascota from "./Mascota";

/** El dibujo de la mascota elegida; sin mascota, nada (los consejos se ven igual, en una tarjeta). */
export default function CaraDelAyudante({ estado, humor, tamano = 64 }: { estado: EstadoAyudante; humor: Humor; tamano?: number }) {
  if (estado.mascota !== "gorila" && estado.mascota !== "coneja") return null;
  return <Mascota tipo={estado.mascota} humor={humor} tamano={tamano} />;
}
