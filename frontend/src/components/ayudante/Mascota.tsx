import type { Humor } from "../../utils/ayudante/consejos";

/*
  Las mascotas del ayudante (openspec ayudante-fitness): un gorila musculoso con
  gorra y lentes, y una coneja deportista con vincha. Son ilustraciones propias
  en public/ayudante (WebP con fondo transparente, un mismo lienzo por personaje
  para que al cambiar de pose no se muevan). Las dos llevan la musculosa de
  Changuito y muñequeras de gimnasio.
  Cinco expresiones: contenta, pensando, festejando, alentando y durmiendo.
  La coneja parpadea (una segunda imagen con los ojos cerrados aparece un
  instante); los dos respiran, y festejando dan un saltito (src/index.css; sin
  movimiento si el sistema lo pide). Desde 64 px se ve el cuerpo entero; mas
  chico no se distingue y se muestra la cara.
*/

export type TipoDeMascota = "gorila" | "coneja";

/** Para la cara: cuanto del alto de la imagen entra en el cuadro; y la proporcion ancho/alto de la imagen. */
const ENCUADRE: Record<TipoDeMascota, { fraccion: number; proporcion: number }> = {
  coneja: { fraccion: 0.46, proporcion: 232 / 520 },
  gorila: { fraccion: 0.45, proporcion: 411 / 520 },
};

const base = import.meta.env.BASE_URL.endsWith("/") ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`;

/** Ruta de la imagen de una pose. */
function imagenDe(tipo: TipoDeMascota, pose: Humor | "parpadeo"): string {
  return `${base}ayudante/${tipo}-${pose}.webp`;
}

type Props = { tipo: TipoDeMascota; humor?: Humor; /** Alto en px. */ tamano?: number; titulo?: string };

export default function Mascota({ tipo, humor = "contenta", tamano = 72, titulo }: Props) {
  const nombre = tipo === "gorila" ? "el gorila" : "la coneja";
  const { fraccion, proporcion } = ENCUADRE[tipo];
  const entero = tamano >= 64;
  const alto = entero ? tamano : tamano / fraccion;
  const ancho = alto * proporcion;
  const estilo = { position: "absolute" as const, top: 0, left: "50%", height: alto, width: ancho, maxWidth: "none", marginLeft: -ancho / 2 };
  const parpadea = tipo === "coneja" && humor === "contenta";
  return (
    <span
      role="img"
      aria-label={titulo ?? `Tu ayudante, ${nombre}, sonriendo con su musculosa de Changuito`}
      className="relative shrink-0 inline-block overflow-hidden"
      style={{ width: entero ? tamano * 0.8 : tamano, height: tamano }}
      data-humor={humor}
      data-mascota={tipo}
    >
      <span className={humor === "festejando" ? "mascota-festeja" : "mascota-cuerpo"} style={{ position: "absolute", inset: 0 }}>
        <img key={humor} src={imagenDe(tipo, humor)} alt="" aria-hidden="true" draggable={false} decoding="async" className="mascota-entra" style={estilo} />
        {parpadea && <img src={imagenDe(tipo, "parpadeo")} alt="" aria-hidden="true" draggable={false} decoding="async" className="mascota-parpadeo" style={estilo} />}
      </span>
    </span>
  );
}
