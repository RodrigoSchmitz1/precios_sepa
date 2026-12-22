/* Las animaciones de una sola vez. Sin element.animate (tests) o con "Reducir movimiento", nada se mueve. */

export const HOJA = "cubic-bezier(.32,.72,0,1)";
export const SALE = "cubic-bezier(.23,1,.32,1)";

export function hayMovimiento(): boolean {
  if (typeof Element === "undefined" || typeof Element.prototype.animate !== "function") return false;
  return !(typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
}

export function animar(el: Element | null | undefined, cuadros: Keyframe[], opciones: KeyframeAnimationOptions): Animation | null {
  return el && hayMovimiento() ? el.animate(cuadros, opciones) : null;
}
