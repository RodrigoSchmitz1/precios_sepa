/*
  Las figuras y los dibujos que ocupan el lugar de las fotos. Todo es SVG fijo
  (trazos.ts): lo que escribe una persona nunca pasa por aca. Las caras y las
  miniaturas van como imagen, no como SVG en la pagina: con decenas de dibujos,
  abrir una pantalla tardaba de mas (ver docs/DECISIONES.md). Los premios quedan
  en la pagina porque se arman por piezas.
*/
import { colorDe, figuraSvg } from "./figura";
import type { Dibujado, Pieza } from "./ejemplos";
import { DEGRADADOS, OBJETOS, TONOS } from "./trazos";

/** Los degradados de todos los dibujos, una vez por pagina. */
export function Degradados() {
  return <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }} dangerouslySetInnerHTML={{ __html: `<defs>${DEGRADADOS}</defs>` }} />;
}

const hechas = new Map<string, string>();

/* Un SVG suelto como direccion de imagen, con sus degradados. */
function imagenSvg(vista: string, contenido: () => string, clave: string): string {
  let src = hechas.get(clave);
  if (!src) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vista}"><defs>${DEGRADADOS}</defs>${contenido()}</svg>`;
    src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    hechas.set(clave, src);
  }
  return src;
}

/** La cara en un circulo: el lugar de la foto de perfil. */
export function Cara({ id, className }: { id: number; className?: string }) {
  const src = imagenSvg("8 0 84 84", () => `<rect x="8" width="84" height="84" fill="url(#com-f${colorDe(id)})"/>${figuraSvg(id)}`, `cara ${id}`);
  return (
    <span className={className ? `cara ${className}` : "cara"}>
      <img src={src} alt="" width="84" height="84" />
    </span>
  );
}

const poner = (objeto: keyof typeof OBJETOS, x: number, y: number, escala: number, giro = 0, clase = "") =>
  `<g${clase ? ` class="${clase}"` : ""}><g transform="translate(${x} ${y}) scale(${escala / 100}) rotate(${giro} 50 50)">${OBJETOS[objeto]}</g></g>`;

function paisaje(cual: Dibujado["paisaje"], alto: number, color: number): string {
  const t = TONOS[color];
  if (cual === "sierra")
    return `<circle cx="78" cy="26" r="11" fill="#fff" opacity=".75"/><path fill="${t[2]}" opacity=".5" d="M0 ${alto * 0.55}l22-20 20 16 24-26 34 26v${alto}H0z"/><path fill="${t[3]}" opacity=".45" d="M0 ${alto * 0.72}l30-16 26 12 20-12 24 14v${alto}H0z"/>`;
  if (cual === "ventana")
    return `<g fill="#fff" opacity=".5"><rect x="56" y="10" width="17" height="${alto * 0.3}" rx="2"/><rect x="76" y="10" width="17" height="${alto * 0.3}" rx="2"/></g><path fill="#fff" opacity=".22" d="M56 ${alto * 0.34}h37L70 ${alto}H12z"/>`;
  if (cual === "disco") return `<circle cx="50" cy="${alto * 0.5}" r="38" fill="${t[2]}" opacity=".38"/>`;
  return "";
}

/** La miniatura dibujada de una publicacion. */
export function Escena({ personaId, dibujo }: { personaId: number; dibujo: Dibujado }) {
  const { alto, persona, objeto, x, y, escala, giro } = dibujo;
  const color = colorDe(personaId);
  const src = imagenSvg(
    `0 0 100 ${alto}`,
    () =>
      [
        `<rect width="100" height="${alto}" fill="url(#com-f${color})"/>`,
        paisaje(dibujo.paisaje, alto, color),
        persona ? `<g transform="translate(${persona[0]} ${alto - 122 * persona[1]}) scale(${persona[1]})">${figuraSvg(personaId)}</g>` : "",
        poner(objeto, x, y, escala, giro),
      ].join(""),
    `escena ${personaId} ${JSON.stringify(dibujo)}`,
  );
  return <img src={src} alt="" width="100" height={alto} />;
}

const HALO = `<circle cx="100" cy="70" r="92" fill="#fff" opacity=".13"/>`;

const premio = (piezas: readonly Pieza[], clase: string) => HALO + piezas.map(([o, x, y, e]) => poner(o, x, y, e, 0, clase)).join("");

/**
 * El dibujo de un premio. `porPiezas`: queda en la pagina y cada pieza lleva la
 * clase "pz", para armarlo al abrir el desafio. Si no, es una imagen, con lugar
 * para lo que se sale del cuadro (el halo llega hasta 192 x -22).
 */
export function Dibujo({ piezas, ancho, porPiezas = false }: { piezas: readonly Pieza[]; ancho: number; porPiezas?: boolean }) {
  if (porPiezas)
    return (
      <span className="dibujo">
        <svg width={ancho} viewBox="0 0 172 146" aria-hidden="true" overflow="visible" dangerouslySetInnerHTML={{ __html: premio(piezas, "pz") }} />
      </span>
    );
  const porUnidad = ancho / 172;
  const src = imagenSvg("0 -22 192 184", () => premio(piezas, ""), `premio ${JSON.stringify(piezas)}`);
  return (
    <span className="dibujo" style={{ marginRight: -20 * porUnidad, marginBottom: -16 * porUnidad }}>
      <img src={src} alt="" width={Math.round(192 * porUnidad)} height={Math.round(184 * porUnidad)} />
    </span>
  );
}
