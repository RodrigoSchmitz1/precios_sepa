/*
  Ticket por foto (openspec recorrido-completo-probado), solo en local: la API
  devuelve la lectura fija de api/fixtures/ticket_leido.json sin llamar a Gemini.
*/
import { readFileSync } from "node:fs"
import { expect, test } from "@playwright/test"
import { PRODUCCION, revisarPantalla } from "./comun"
import { Vigia } from "./estricto"

const LECTURA = JSON.parse(readFileSync(new URL("../../api/fixtures/ticket_leido.json", import.meta.url), "utf-8"))
const LINEAS: number = LECTURA.fotos[0].lineas.length

test.skip(PRODUCCION, "contra produccion no se suben fotos")

test("cargar una foto de ticket, revisarla y guardarla", async ({ page }) => {
  const vigia = new Vigia(page)
  await page.goto("/gastos")
  // La foto es una captura de la propia pagina: la API de prueba no la lee.
  const foto = { name: "ticket.png", mimeType: "image/png", buffer: await page.screenshot() }

  await page.getByRole("button", { name: /Sacar foto del ticket/ }).click()
  await expect(page.getByRole("heading", { name: "Antes de la primera foto" })).toBeVisible()
  await revisarPantalla(vigia, "Aviso antes de la primera foto")
  const eleccion = page.waitForEvent("filechooser")
  await page.getByRole("button", { name: "Acepto y saco la foto" }).click()
  const lectura = page.waitForResponse("**/gastos/leer-ticket")
  await (await eleccion).setFiles(foto)
  // Reconocido es la linea que quedo vinculada a un producto de SEPA.
  const { ticket } = await (await lectura).json()
  expect(ticket.lineas.filter((l: { id_producto: string | null }) => l.id_producto)).toHaveLength(LINEAS)

  await expect(page.getByRole("heading", { name: "Revisá el ticket" })).toBeVisible()
  await expect(page.locator('button[aria-label^="Sacar "]')).toHaveCount(LINEAS)
  await revisarPantalla(vigia, "Revisar el ticket")
  await page.getByRole("button", { name: "Guardar", exact: true }).click()

  await expect(page.getByRole("region", { name: "Resumen del mes" })).toContainText("4.954")
  const movimientos = page.getByRole("region", { name: /Movimientos/ })
  await expect(movimientos).toContainText(`${LINEAS} productos · ticket`)
  await movimientos.locator("summary").first().click()
  await revisarPantalla(vigia, "Mis gastos con el ticket")
})
