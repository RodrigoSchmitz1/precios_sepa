/*
  Las reglas estrictas de cada pantalla (openspec recorrido-completo-probado):
  consola sin errores, ninguna respuesta 4xx o 5xx que el paso no espere, nada
  mas ancho que la pantalla, controles de 24 x 24 px como minimo y ninguna
  violacion de accesibilidad "serious" o "critical" segun axe.
*/
import AxeBuilder from "@axe-core/playwright"
import type { Page } from "@playwright/test"
import { EXCEPCIONES_AXE } from "./excepciones-axe"

export const MINIMO_TOCABLE_PX = 24

export class Vigia {
  private consola: string[] = []
  private respuestas: string[] = []
  private esperadas: { url: RegExp; estado: number }[] = []
  private readonly page: Page

  constructor(page: Page) {
    this.page = page
    page.on("console", (mensaje) => {
      if (mensaje.type() !== "error") return
      // El navegador anota cada respuesta mala tambien en la consola: la cuenta la regla de respuestas.
      if (mensaje.text().startsWith("Failed to load resource")) return
      this.consola.push(mensaje.text())
    })
    page.on("pageerror", (error) => this.consola.push(`excepcion sin atrapar: ${error.message}`))
    page.on("response", (r) => {
      if (r.status() < 400) return
      // No todos los productos tienen foto: la app muestra un icono en su lugar (estilo-nuevo-e-inicio).
      if (r.status() === 404 && r.url().includes("/api/fotos/")) return
      // 503 es que la fuente de la foto, un servidor ajeno, no contesto a tiempo: tambien va el icono.
      if (r.status() === 503 && r.url().includes("/api/fotos/")) return
      if (this.esperadas.some((e) => e.estado === r.status() && e.url.test(r.url()))) return
      this.respuestas.push(`${r.status()} ${r.request().method()} ${r.url()}`)
    })
  }

  captura() {
    return this.page.screenshot({ fullPage: true, scale: "css" })
  }

  /** Una respuesta mala que el paso espera. */
  esperar(url: RegExp, estado: number) {
    this.esperadas.push({ url, estado })
  }

  /** Todo lo que esta mal en la pantalla de ahora, y vacia lo acumulado. */
  async problemas(pantalla: string): Promise<string[]> {
    // Que termine de llegar lo pedido; el mapa puede seguir bajando teselas.
    await this.page.waitForLoadState("networkidle", { timeout: 10_000 }).catch(() => {})
    const medidos = await medir(this.page)
    const axe = await violacionesDeAxe(this.page, pantalla)
    const todo = [
      ...this.consola.map((t) => `consola: ${t}`),
      ...this.respuestas.map((t) => `respuesta: ${t}`),
      ...medidos,
      ...axe,
    ]
    this.consola = []
    this.respuestas = []
    return todo.map((t) => `[${pantalla}] ${t}`)
  }
}

/** Desborde a lo ancho y controles chicos, medidos elemento por elemento (no con scrollWidth). */
async function medir(page: Page): Promise<string[]> {
  return page.evaluate((minimo) => {
    const ancho = document.documentElement.clientWidth
    const problemas: string[] = []

    const nombre = (el: Element) => {
      const texto = (el.getAttribute("aria-label") || (el as HTMLElement).innerText || el.getAttribute("placeholder") || "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 60)
      return `<${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}> "${texto}"`
    }
    const visible = (el: Element) => {
      const caja = el.getBoundingClientRect()
      if (caja.width === 0 || caja.height === 0) return false
      return el.checkVisibility({ visibilityProperty: true, opacityProperty: true })
    }
    // Lo que se corta o se desplaza dentro de su propia caja no ensancha la pagina.
    const recortado = (el: Element) => {
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
        if (getComputedStyle(p).overflowX !== "visible") return true
      }
      return false
    }
    // Solo para lectores de pantalla (sr-only): 1 px y recortado, no se toca.
    const soloLector = (el: Element) => {
      const caja = el.getBoundingClientRect()
      return caja.width <= 1 && caja.height <= 1
    }

    const afuera = new Set<Element>()
    for (const el of document.body.querySelectorAll("*")) {
      if (!visible(el) || soloLector(el) || recortado(el)) continue
      const caja = el.getBoundingClientRect()
      if (caja.width > ancho + 0.5 || caja.right > ancho + 0.5 || caja.left < -0.5) {
        afuera.add(el)
        // Se nombra el de mas afuera, no cada hijo que arrastra.
        if (!el.parentElement || !afuera.has(el.parentElement)) {
          problemas.push(`mas ancho que la pantalla (${Math.round(caja.left)} a ${Math.round(caja.right)} de ${ancho} px): ${nombre(el)}`)
        }
      }
    }

    const tocables = 'button, a[href], input:not([type="hidden"]), select, textarea, summary, [role="button"]'
    for (const el of document.querySelectorAll(tocables)) {
      if (!visible(el) || soloLector(el)) continue
      // Una casilla dentro de su <label> se toca en toda la etiqueta.
      const blanco = el.matches('input[type="checkbox"], input[type="radio"]') ? (el.closest("label") ?? el) : el
      const caja = blanco.getBoundingClientRect()
      if (caja.width < minimo - 0.5 || caja.height < minimo - 0.5) {
        problemas.push(`control de ${Math.round(caja.width)} x ${Math.round(caja.height)} px (minimo ${minimo}): ${nombre(el)}`)
      }
    }
    return problemas
  }, MINIMO_TOCABLE_PX)
}

async function violacionesDeAxe(page: Page, pantalla: string): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).analyze()
  return violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .flatMap((v) =>
      v.nodes.flatMap((n) => {
        // En contraste, el par de colores: es lo que identifica la falla.
        const datos = n.any[0]?.data as { fgColor?: string; bgColor?: string } | undefined
        const colores = datos?.fgColor ? `${datos.fgColor} sobre ${datos.bgColor}` : ""
        const selector = n.target.join(" ")
        const exceptuada = EXCEPCIONES_AXE.some(
          (e) => e.regla === v.id && e.pantalla.test(pantalla) && e.elemento.test(colores || `${selector} ${n.html}`),
        )
        if (exceptuada) return []
        return [`accesibilidad (${v.impact}) ${v.id}: ${colores || v.help} en ${selector} ${n.html.slice(0, 100)}`]
      }),
    )
}
