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
  await expect(page.locator("[data-renglon]")).toHaveCount(LINEAS)
  await revisarPantalla(vigia, "Revisar el ticket")
  // Un toque, sin desplazarse hasta el final (openspec confirmar-lectura-del-ticket).
  const guardar = page.getByRole("button", { name: "Está bien, guardar" })
  await expect(guardar).toBeInViewport({ ratio: 1 })
  await guardar.click()

  await expect(page.getByRole("region", { name: "Resumen del mes" })).toContainText("4.954")
  const movimientos = page.getByRole("region", { name: /Movimientos/ })
  await expect(movimientos).toContainText(`${LINEAS} productos · ticket`)
  await movimientos.locator("summary").first().click()
  await revisarPantalla(vigia, "Mis gastos con el ticket")
})

test("corregir un renglón y correr los nombres antes de guardar", async ({ page }) => {
  const vigia = new Vigia(page)
  // El aviso de la primera foto ya lo recorre la prueba de arriba.
  await page.addInitScript(() => window.localStorage.setItem("changuito.gastos.aviso.v1", "1"))
  await page.goto("/gastos")
  const foto = { name: "ticket.png", mimeType: "image/png", buffer: await page.screenshot() }
  const eleccion = page.waitForEvent("filechooser")
  await page.getByRole("button", { name: /Sacar foto del ticket/ }).click()
  await (await eleccion).setFiles(foto)

  const renglones = page.locator("[data-renglon]")
  await expect(renglones).toHaveCount(LINEAS)
  await renglones.nth(0).getByRole("button").first().click()
  await page.getByLabel("Nombre", { exact: true }).fill("YERBA DE PRUEBA")
  await revisarPantalla(vigia, "Corregir un renglón")
  await page.getByRole("button", { name: /Subir los nombres/ }).click()
  await expect(page.getByText("Falta el nombre de 1 renglón.")).toBeVisible()
  await expect(page.getByRole("button", { name: "Está bien, guardar" })).toBeDisabled()
  await page.getByRole("button", { name: "Deshacer" }).click()

  await page.getByRole("button", { name: "Ver la foto" }).click()
  await expect(page.getByRole("dialog", { name: "Fotos del ticket" })).toBeVisible()
  await revisarPantalla(vigia, "La foto del ticket")
  await page.getByRole("button", { name: "Cerrar" }).click()

  await expect(renglones.nth(0)).toContainText("YERBA DE PRUEBA")
  await page.getByRole("button", { name: "Está bien, guardar" }).click()
  await expect(page.getByRole("region", { name: /Movimientos/ })).toContainText(`${LINEAS} productos · ticket`)
})
