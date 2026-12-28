/*
  Al sumar, la foto vuela hasta el changuito de la barra (openspec
  detalle-de-producto): el unico efecto de la pantalla. Solo transform y opacity,
  una vez, sin demorar el boton. Sin barra (computadora) o con "Reducir
  movimiento" no hay vuelo.
*/
export function volarAlChanguito(foto: HTMLElement | null) {
  const destino = document.querySelector<HTMLElement>("[data-changuito]");
  if (!foto || !destino || typeof foto.animate !== "function") return;
  if (typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const f = foto.getBoundingClientRect();
  const c = destino.getBoundingClientRect();
  if (!f.width || !c.width) return;
  const copia = foto.cloneNode() as HTMLElement;
  copia.removeAttribute("class");
  copia.setAttribute("aria-hidden", "true");
  copia.style.cssText = `position:fixed;z-index:1400;pointer-events:none;object-fit:contain;left:${f.x}px;top:${f.y}px;width:${f.width}px;height:${f.height}px`;
  document.body.append(copia);
  const x = c.x + c.width / 2 - f.x - f.width / 2;
  const y = c.y + c.height / 2 - f.y - f.height / 2;
  const vuelo = copia.animate(
    [
      { transform: "none", opacity: 1 },
      { transform: `translate(${x * 0.35}px,${y * 0.2 - 40}px) scale(.62) rotate(-9deg)`, opacity: 1, offset: 0.42 },
      { transform: `translate(${x}px,${y}px) scale(.12) rotate(14deg)`, opacity: 0.4 },
    ],
    { duration: 500, easing: "cubic-bezier(.45,.05,.55,.95)" },
  );
  vuelo.onfinish = () => {
    copia.remove();
    destino.animate([{ transform: "scale(1)" }, { transform: "scale(1.13)" }, { transform: "scale(1)" }], { duration: 240, easing: "ease-out" });
  };
  vuelo.oncancel = () => copia.remove();
}
