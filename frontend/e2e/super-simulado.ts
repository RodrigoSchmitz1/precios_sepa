/* El super se simula: el carrito, el retiro y el envio, sin salir a la red. */
import type { Page } from "@playwright/test"

const SITIOS: Record<string, string> = { Carrefour: "Carrefour", "Market (Carrefour)": "Carrefour", "Express (Carrefour)": "Carrefour", Dia: "Día", Changomas: "ChangoMás", HiperChangomas: "ChangoMás", SuperChangomas: "ChangoMás" }

export async function superSimulado(page: Page) {
  await page.context().route("https://super.invalid/**", (r) => r.fulfill({ contentType: "text/html", body: "<title>super</title>" }))
  await page.route("**/api/carrito", async (r) => {
    const { cadena } = r.request().postDataJSON() as { cadena: string }
    await r.fulfill({
      json: { cadena, sitio: SITIOS[cadena] ?? cadena, modo: "carrito", url: "https://super.invalid/carrito", faltan: [], sin_respuesta: [], envio: { precio: 3990 }, retiro: { lugar: "Almagro", km: 0.5, precio: 799 } },
    })
  })
}
