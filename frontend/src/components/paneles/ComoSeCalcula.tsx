import type { ReactNode } from "react";

/* La explicacion larga de un bloque, plegada: afuera queda una sola frase. */
export default function ComoSeCalcula({ children }: { children: ReactNode }) {
  return (
    <details className="mt-2">
      <summary className="cursor-pointer list-none inline-flex items-center min-h-8 text-xs font-semibold text-tinta-suave underline underline-offset-2">
        ¿Cómo se calcula?
      </summary>
      <div className="pt-1 grid gap-1 text-xs text-tinta-media leading-relaxed">{children}</div>
    </details>
  );
}
