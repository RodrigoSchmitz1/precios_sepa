/* Lo que comparten los recorridos: la zona fija, revisar cada pantalla y donde esta la API. */
import { expect, test, type Page } from "@playwright/test"
import type { Vigia } from "./estricto"

export const PRODUCCION = !!process.env.E2E_BASE
export const API = PRODUCCION ? `${process.env.E2E_BASE}/api` : "http://127.0.0.1:8011/api"

/** Falla sin cortar el recorrido: asi una corrida junta todo lo que esta mal. */
export async function revisarPantalla(vigia: Vigia, pantalla: string) {
  const problemas = await vigia.problemas(pantalla)
  // La captura de cada pantalla que falla queda en el informe (npx playwright show-report).
  if (problemas.length > 0) await test.info().attach(pantalla, { body: await vigia.captura(), contentType: "image/png" })
  expect.soft(problemas, `reglas estrictas en "${pantalla}"`).toEqual([])
}

/** Palermo (CABA): muchas cadenas, para que comparar tenga sentido todos los dias. */
export async function elegirZona(page: Page) {
  await page.getByRole("banner").getByRole("button", { name: /Elegí tu (zona|barrio)|Tu zona/ }).click()
  const panel = page.getByRole("dialog", { name: "¿Dónde comprás?" })
  await panel.getByLabel("O buscá tu barrio o localidad").fill("Palermo")
  await panel.getByRole("list", { name: "Zonas encontradas" }).getByRole("button", { name: /^Palermo/ }).first().click()
  await expect(panel).toBeHidden()
  await expect(page.getByRole("banner").getByRole("button", { name: /Palermo/ })).toBeVisible()
}

/** Hoy en Argentina, AAAA-MM-DD. */
export function hoy(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires" }).format(new Date())
}
