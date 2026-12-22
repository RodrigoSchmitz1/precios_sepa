import type { LucideIcon } from "lucide-react";

/*
  El unico juego de iconos de la app (openspec estilo-nuevo-e-inicio): Lucide,
  de un color (el del texto) y un grosor. Es decorativo: un boton sin texto al
  lado lleva su propio aria-label.
*/
export default function Icono({ de: Dibujo, tam = 24, className }: { de: LucideIcon; tam?: number; className?: string }) {
  return <Dibujo size={tam} strokeWidth={1.9} aria-hidden="true" focusable="false" className={className ? `shrink-0 ${className}` : "shrink-0"} />;
}
