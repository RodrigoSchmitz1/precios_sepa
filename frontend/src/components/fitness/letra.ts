/* Anybody, la letra de las cifras de Fitness: se carga desde Fitness y no en toda la app. */
const DIRECCION = "https://fonts.googleapis.com/css2?family=Anybody:wdth,wght@50..150,100..900&display=swap";

export function cargarLetra(): void {
  if (document.querySelector(`link[href="${DIRECCION}"]`)) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = DIRECCION;
  document.head.appendChild(link);
}
