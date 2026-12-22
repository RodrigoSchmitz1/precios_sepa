/*
  Ticket por foto (openspec recorrido-completo-probado), solo en local: la API
  devuelve la lectura fija de api/fixtures/ticket_leido.json sin llamar a Gemini.
*/
import { readFileSync } from "node:fs"
import { expect, test } from "@playwright/test"
import { elegirZona, PRODUCCION, revisarPantalla } from "./comun"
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
  await page.getByRole("button", { name: "Saltear" }).click()
  await page.getByRole("button", { name: "Listo" }).click()

  await expect(page.getByRole("region", { name: "Resumen del mes" })).toContainText("4.954")
  await page.getByRole("button", { name: "Por día" }).click()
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
  await page.getByRole("button", { name: "Saltear" }).click()
  await page.getByRole("button", { name: "Listo" }).click()
  await page.getByRole("button", { name: "Por día" }).click()
  await expect(page.getByRole("region", { name: /Movimientos/ })).toContainText(`${LINEAS} productos · ticket`)
})

test("al guardar dice cuánto ahorraste y Tu mes lo suma", async ({ page }) => {
  const vigia = new Vigia(page)
  await page.addInitScript(() => window.localStorage.setItem("changuito.gastos.aviso.v1", "1"))
  // Precios fijos para la comparación: con los del día, los tres productos del ticket
  // no siempre están en dos cadenas de la zona, y entonces (bien) no se compara.
  await page.route("**/mismo-producto/lista", (ruta) => {
    const { items } = ruta.request().postDataJSON() as { items: { id_producto: string }[] }
    return ruta.fulfill({
      json: {
        productos: items.map((i) => ({ id_producto: i.id_producto, precios: { Coto: 2000, Disco: 2500 } })),
        no_encontrados: [], cadenas: [], combinando_cadenas: 0, fecha_datos: null,
      },
    })
  })
  await page.goto("/gastos")
  await elegirZona(page)
  const foto = { name: "ticket.png", mimeType: "image/png", buffer: await page.screenshot() }
  const eleccion = page.waitForEvent("filechooser")
  await page.getByRole("button", { name: /Sacar foto del ticket/ }).click()
  await (await eleccion).setFiles(foto)
  await page.getByRole("button", { name: "Está bien, guardar" }).click()

  // Tres productos a $ 2.500 en Disco contra $ 4.954 del ticket.
  const resultado = page.getByRole("dialog", { name: "Ticket leído" })
  await expect(resultado).toContainText("Con esta foto")
  await expect(resultado).toContainText(/este ticket te salía|más barat/)
  await resultado.getByText("¿Cómo se calcula?").click()
  await expect(resultado).toContainText("Frente a Disco, la más cara de tu zona")
  await revisarPantalla(vigia, "Resultado del ticket")
  // La cifra sube contando: se lee cuando llegó, o sea cuando dejó de cambiar.
  const cifra = resultado.locator("[data-ahorro]")
  await page.waitForTimeout(1500)
  const ahorro = (await cifra.textContent())!
  await resultado.getByRole("button", { name: "Listo" }).click()

  await page.getByRole("region", { name: "Resumen del mes" }).getByRole("link", { name: /Ver tu mes/ }).click()
  const seccion = page.getByRole("region", { name: "Changuito te ayudó a ahorrar" })
  await expect(seccion).toContainText("Frente al súper más caro de tu zona")
  await expect(seccion).toContainText(ahorro)
  // La barra de abajo funde el color al cambiar de sección: axe no tiene que medir a mitad de camino.
  await expect(page.getByRole("navigation", { name: "Secciones" }).getByRole("link", { name: "Gastos" })).toHaveCSS("color", "rgb(74, 82, 114)")
  await revisarPantalla(vigia, "Tu mes con el ahorro")
})
