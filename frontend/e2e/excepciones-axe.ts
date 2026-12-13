/*
  Violaciones de accesibilidad que ya estaban cuando se armo la suite
  (openspec recorrido-completo-probado). Solo fallas viejas, cada una con fecha
  y motivo; se van bajando. Ninguna nueva sin motivo.
*/
export type ExcepcionAxe = {
  /** El id de la regla de axe. */
  regla: string
  /** En que pantallas del recorrido. */
  pantalla: RegExp
  /** En contraste, el par "#texto sobre #fondo"; en las demas, selector y HTML del elemento. */
  elemento: RegExp
  fecha: string
  motivo: string
}

// Todas de la primera corrida (13-12-2026). Ver docs/DECISIONES.md.
const PRIMERA_CORRIDA = { pantalla: /./, fecha: "2026-12-13" }

export const EXCEPCIONES_AXE: ExcepcionAxe[] = [
  {
    ...PRIMERA_CORRIDA,
    regla: "color-contrast",
    elemento: /^#7a82a1 sobre #(ffffff|f4f5fb|eef0f8|eeeaff)$/,
    motivo: "el gris suave (tinta-suave) en textos chicos: cambiar el color es una decisión de diseño de todo el sitio",
  },
  {
    ...PRIMERA_CORRIDA,
    regla: "color-contrast",
    elemento: /^#3e6fd0 sobre #eaf0fc$/,
    motivo: "la etiqueta azul de las promos sin porcentaje anunciado",
  },
  {
    ...PRIMERA_CORRIDA,
    regla: "color-contrast",
    elemento: /^#087f5b sobre #eeeaff$/,
    motivo: "el verde de ahorro sobre el fondo lila",
  },
  {
    ...PRIMERA_CORRIDA,
    regla: "label-content-name-mismatch",
    elemento: /aria-label="(Pesos|Dólares)"/,
    motivo: "los botones $ y US$ de Tarjeta se nombran Pesos y Dólares",
  },
]
