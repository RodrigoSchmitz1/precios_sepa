/*
  Dos telefonos del mismo hogar (openspec recorrido-completo-probado), solo en
  local: cuentas de prueba en memoria. Lista en vivo, quien pago y "Saldamos".
*/
import { expect, test, type Browser, type BrowserContextOptions, type Page } from "@playwright/test"
import { PRODUCCION, revisarPantalla } from "./comun"
import { Vigia } from "./estricto"

test.skip(PRODUCCION, "contra produccion no se inicia sesion")

/** Cuanto puede tardar en verse en el otro telefono. */
const EN_VIVO = { timeout: 15_000 }

async function telefono(browser: Browser, opciones: BrowserContextOptions, nombre: string) {
  const contexto = await browser.newContext(opciones)
  const page = await contexto.newPage()
  // El proveedor de prueba pide el nombre con window.prompt.
  page.on("dialog", (d) => void d.accept(nombre))
  return { contexto, page, vigia: new Vigia(page) }
}

/*
  En Mis gastos la app sincroniza al abrir la pantalla (y cada 60 s): para el
  saldo se la vuelve a abrir, como haria una persona, hasta que llegue lo del
  otro. El limite de 15 s del spec es para la lista.
*/
async function alAbrir(page: Page, esperado: string | RegExp) {
  await expect(async () => {
    await page.goto("/gastos")
    await expect(page.getByRole("region", { name: "Saldo del hogar" })).toContainText(esperado, { timeout: 6_000 })
  }).toPass({ timeout: 40_000 })
}

async function entrar(page: Page) {
  await page.getByRole("button", { name: "Continuar con Google" }).first().click()
}

test("dos telefonos del mismo hogar", async ({ browser, contextOptions, viewport, userAgent, isMobile, hasTouch, deviceScaleFactor, baseURL, locale, timezoneId }, info) => {
  const opciones = { ...contextOptions, viewport, userAgent, isMobile, hasTouch, deviceScaleFactor, baseURL, locale, timezoneId }
  // Cuentas nuevas en cada corrida y proyecto: el nombre da el uid de prueba.
  const sufijo = `${info.project.name}${info.retry}`
  const ana = `Ana ${sufijo}`
  const beto = `Beto ${sufijo}`
  const a = await telefono(browser, opciones, ana)
  const b = await telefono(browser, opciones, beto)

  await test.step("A crea el hogar e invita a B", async () => {
    await a.page.goto("/gastos")
    await a.page.getByRole("button", { name: "Compartir con mi hogar" }).click()
    await entrar(a.page)
    await a.page.getByRole("button", { name: "Crear un hogar" }).click()
    await a.page.locator("summary").filter({ hasText: /hogar/i }).first().click()
    await a.page.getByRole("button", { name: "Invitar a alguien" }).click()
    const link = await a.page.getByText(/\/gastos\/unirse#c=/).innerText()
    await revisarPantalla(a.vigia, "Hogar con la invitacion")

    await b.page.goto(link.trim())
    await revisarPantalla(b.vigia, "Invitacion sin sesion")
    await entrar(b.page)
    await expect(b.page.getByRole("heading", { name: `¿Te sumás al hogar de ${ana}?` })).toBeVisible()
    await revisarPantalla(b.vigia, "Invitacion")
    await b.page.getByRole("button", { name: "Sí, sumarme" }).click()
    await expect(b.page).toHaveURL(/\/gastos$/)
  })

  await test.step("lo que A agrega y tacha se ve en B", async () => {
    await a.page.goto("/lista?buscar=leche")
    await b.page.goto("/lista?super=1")
    await a.page.getByRole("search").getByRole("button", { name: /^Sumar .*leche/i }).first().click()
    await a.page.getByRole("search").getByRole("button", { name: "Listo" }).click()
    const enB = b.page.getByRole("checkbox", { name: /leche.*en el changuito/i })
    // soft: si tarda mas que lo pedido es una falla, pero el recorrido sigue.
    await expect.soft(enB, "A agrega y B lo ve en menos de 15 s").toBeVisible(EN_VIVO)
    await expect(enB).toBeVisible()
    await a.page.goto("/lista?super=1")
    await a.page.getByRole("checkbox", { name: /leche.*en el changuito/i }).click()
    await expect.soft(enB, "A tacha y B lo ve tachado en menos de 15 s").toBeChecked(EN_VIVO)
    await expect(enB).toBeChecked()
    await revisarPantalla(a.vigia, "Lista del hogar en A")
    await revisarPantalla(b.vigia, "Lista del hogar en B")
  })

  await test.step("un gasto con quién pagó mueve el saldo en los dos", async () => {
    await a.page.goto("/gastos")
    await a.page.getByRole("button", { name: /Anotar un monto/ }).click()
    await a.page.getByLabel("¿Dónde o en qué?").fill("Coto")
    await a.page.getByLabel("Monto").fill("10000")
    await revisarPantalla(a.vigia, "Anotar un gasto del hogar")
    await a.page.getByRole("button", { name: "Guardar" }).click()
    for (const t of [a, b]) {
      await alAbrir(t.page, /\$\s?5\.000/)
      await revisarPantalla(t.vigia, `Saldo del hogar en ${t === a ? "A" : "B"}`)
    }
  })

  await test.step("Saldamos deja el saldo en cero en los dos", async () => {
    const saldo = b.page.getByRole("region", { name: "Saldo del hogar" })
    await saldo.getByRole("button", { name: "Saldamos" }).click()
    await saldo.getByRole("button", { name: /^Confirmar/ }).click()
    for (const t of [b, a]) {
      await alAbrir(t.page, "Están a mano")
      await revisarPantalla(t.vigia, `A mano en ${t === a ? "A" : "B"}`)
    }
  })

  await a.contexto.close()
  await b.contexto.close()
})
