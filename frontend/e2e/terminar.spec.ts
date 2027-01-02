/*
  Terminar la compra (openspec terminar-la-compra): los toques que cuesta y el
  dictado manteniendo apretado Mi compra. El super se simula: lo que se prueba es la
  app, y que un super cambie su sitio no tiene que hacer fallar esto.
*/
import { expect, test, type Page } from "@playwright/test"
import { elegirZona, revisarPantalla } from "./comun"
import { Vigia } from "./estricto"
import { vigilarEscrituras } from "./sin-escrituras"
import { superSimulado } from "./super-simulado"

async function armarLista(page: Page) {
  await page.goto("/")
  await page.getByRole("region", { name: "Bienvenida a Changuito" }).getByRole("button", { name: "Saltar" }).click()
  await elegirZona(page)
  // Se entra por la barra y no con goto: el inicio reescribe su direccion mientras carga y cortaria la navegacion.
  await page.getByRole("navigation", { name: "Secciones" }).getByRole("link", { name: /^Mi compra/ }).click()
  // La zona, al cargar, reescribe la direccion: hasta entonces no se escribe en el buscador.
  await expect(page).toHaveURL(/zona=/)
  await page.getByRole("button", { name: /Yerba, leche, jabón/ }).click()
  await page.getByRole("searchbox", { name: "Buscar un producto" }).fill("leche, fideos, yerba, aceite, arroz")
  await page.getByRole("button", { name: "Anotar los 5 productos" }).click()
  await expect(page.getByText("Anotamos 5 cosas")).toBeVisible()
  await page.goto("/lista")
}

test("con la lista armada: al súper en 3 toques y la compra guardada en 1", async ({ page }) => {
  const vigia = new Vigia(page)
  const escrituras = vigilarEscrituras(page)
  await superSimulado(page)
  await armarLista(page)
  await expect(page.getByRole("button", { name: /Te conviene/ })).toBeVisible()
  await revisarPantalla(vigia, "Mi compra con la lista")

  // Toque 1.
  await page.getByRole("button", { name: "Terminar la compra" }).click()
  const como = page.getByRole("dialog", { name: "¿Cómo la terminás?" })
  await expect(como.getByRole("button", { name: /La retiro/ })).toBeVisible()
  await revisarPantalla(vigia, "Cómo la terminás")
  // Toque 2.
  await como.getByRole("button", { name: /La retiro/ }).click()
  const pagar = page.getByRole("dialog", { name: /^La retirás en/ })
  await expect(pagar.getByText("Retiro en sucursal")).toBeVisible()
  await revisarPantalla(vigia, "La retirás")
  // Toque 3: se abre el súper.
  const pestana = page.waitForEvent("popup")
  await pagar.getByRole("link", { name: /^Pagar en/ }).click()
  await (await pestana).close()

  await expect(page.getByRole("heading", { name: /^¿Ya pagaste en/ })).toBeVisible()
  await revisarPantalla(vigia, "Ya pagaste")
  // Un toque: queda en Mis gastos.
  await page.getByRole("button", { name: "Sí, pagué" }).click()
  await expect(page.getByText(/Guardada en Gastos/)).toBeVisible()
  await expect(page.getByText(/^Retirás en/)).toBeVisible()
  await revisarPantalla(vigia, "Compra por retirar")
  await page.goto("/gastos")
  await expect(page.getByText(/tiene un total estimado/)).toBeVisible()
  await revisarPantalla(vigia, "Mis gastos con el estimado")

  expect(escrituras(), "pedidos que escriben en el servidor").toEqual([])
})

/** Un reconocimiento de voz falso: entiende "yerba" o niega el permiso. */
async function vozFalsa(page: Page, negada: boolean) {
  await page.addInitScript((sinPermiso) => {
    class Voz {
      onresult: ((e: unknown) => void) | null = null
      onerror: ((e: unknown) => void) | null = null
      onend: (() => void) | null = null
      start() {
        if (sinPermiso) setTimeout(() => (this.onerror?.({ error: "not-allowed" }), this.onend?.()), 50)
      }
      stop() {
        this.onend?.()
      }
      abort() {}
    }
    Object.assign(window, { SpeechRecognition: Voz, webkitSpeechRecognition: Voz })
  }, negada)
}

async function mantenerApretado(page: Page) {
  const compra = page.getByRole("navigation", { name: "Secciones" }).getByRole("link", { name: /^Mi compra/ })
  const caja = (await compra.boundingBox())!
  await page.mouse.move(caja.x + caja.width / 2, caja.y + caja.height / 2)
  await page.mouse.down()
  await page.waitForTimeout(700)
  await page.mouse.up()
}

for (const negada of [false, true]) {
  test(`mantener apretado Mi compra dicta sin irse de la pantalla${negada ? "; con el permiso negado lo dice" : ""}`, async ({ page }) => {
    await vozFalsa(page, negada)
    await page.goto("/gastos")
    await mantenerApretado(page)
    const hoja = page.getByRole("dialog")
    await expect(hoja).toBeVisible()
    await expect(page).toHaveURL(/\/gastos$/)
    if (negada) {
      await expect(hoja).toContainText("no tiene permiso para usar el micrófono")
      await expect(hoja.getByRole("button", { name: "Escribir lo que falta" })).toBeVisible()
    } else {
      await expect(hoja.getByRole("button", { name: "Listo" })).toBeVisible()
    }
    expect(await page.evaluate(() => window.getSelection()?.toString() ?? "")).toBe("")
  })
}
