/*
  Ofertas en una sola pantalla (openspec ofertas-en-una-pantalla): elegir el
  super, bajar a una gondola, abrirla entera, sumar a Mi compra, buscar y
  cambiar de sucursal en el mapa.
*/
import { expect, test } from "@playwright/test"
import { elegirZona, revisarPantalla } from "./comun"
import { Vigia } from "./estricto"
import { vigilarEscrituras } from "./sin-escrituras"

test("lo de un súper, por góndola y en una sola pantalla", async ({ page }) => {
  const vigia = new Vigia(page)
  const escrituras = vigilarEscrituras(page)
  const pidioElMapa: string[] = []
  page.on("request", (r) => {
    if (/MapaDeSucursales|leaflet/i.test(r.url())) pidioElMapa.push(r.url())
  })
  await page.goto("/")
  await page.getByRole("region", { name: "Bienvenida a Changuito" }).getByRole("button", { name: "Saltar" }).click()
  await elegirZona(page)
  await page.getByRole("link", { name: "Todas las ofertas" }).click()

  const supers = page.getByRole("group", { name: "Supermercados" })
  await expect(supers.getByRole("button", { name: "Todos" })).toHaveAttribute("aria-pressed", "true")
  await expect(page.locator("[data-gondola]").first()).toBeVisible()
  await revisarPantalla(vigia, "Ofertas, todos")

  // Uno con muchas ofertas: con cuatro o menos en una gondola no hay "Ver las N".
  await supers.getByRole("button", { name: "Día" }).click()
  await expect(page.getByRole("button", { name: /Cambiar de sucursal/ })).toBeVisible()
  await expect(page.locator("[data-gondola]").first()).toBeVisible()

  // Una góndola: la barra fija la marca y el foco va con ella.
  await page.getByRole("navigation", { name: "Góndolas" }).getByRole("button", { name: "Lácteos" }).click()
  await expect(page.getByRole("heading", { level: 2, name: "Lácteos" })).toBeFocused()
  const fija = page.getByRole("navigation", { name: "Ir a una góndola" })
  await expect(fija.getByRole("button", { name: "Lácteos" })).toHaveAttribute("aria-current", "true")
  await revisarPantalla(vigia, "Ofertas, en Lácteos")

  // "Ver las N" no mueve lo que ya se estaba mirando.
  const lacteos = page.locator("#g-lacteos")
  const verTodas = lacteos.getByRole("button", { name: /^Ver las/ })
  // Al medio de la pantalla: en un celular bajo queda tapado por la barra de abajo,
  // y el desplazamiento que hace el clic para alcanzarlo no es un salto de la app.
  await verTodas.evaluate((b) => b.scrollIntoView({ block: "center", behavior: "instant" }))
  const antes = await page.evaluate(() => window.scrollY)
  await verTodas.click()
  await expect.poll(() => lacteos.locator("[data-oferta]").count()).toBeGreaterThan(4)
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - antes)).toBeLessThan(3)

  await lacteos.getByRole("button", { name: /^Sumar a Mi compra/ }).first().click()
  await lacteos.getByRole("button", { name: /^Sumar a Mi compra/ }).first().click()
  await expect(page.getByRole("navigation", { name: "Secciones" }).getByRole("link", { name: /^Mi compra.*2 productos/ })).toBeVisible()

  await lacteos.locator("[data-oferta]").first().click()
  await expect(page.getByRole("dialog")).toBeVisible()
  await revisarPantalla(vigia, "Ficha de una oferta")
  await page.goBack()
  await expect(page.getByRole("dialog")).toBeHidden()

  const buscador = page.getByRole("searchbox", { name: "Buscar en las ofertas" })
  await buscador.fill("zzzz")
  await expect(page.getByRole("heading", { name: /Hoy no hay ofertas de “zzzz”/ })).toBeVisible()
  await revisarPantalla(vigia, "Ofertas sin resultados")
  await page.getByRole("button", { name: "Borrar" }).click()

  expect(pidioElMapa, "el mapa no se descarga antes de abrirlo").toEqual([])
  await page.getByRole("button", { name: "Mapa" }).click()
  const mapa = page.getByRole("dialog")
  await expect(mapa.getByRole("list", { name: "Sucursales cercanas" })).toBeVisible()
  await revisarPantalla(vigia, "Mapa de sucursales")
  await mapa.getByRole("list", { name: "Sucursales cercanas" }).getByRole("button").last().click()
  await mapa.getByRole("button", { name: /^Ver las/ }).click()
  await expect(mapa).toBeHidden()
  await expect(page.getByRole("button", { name: /Cambiar de sucursal/ })).toBeVisible()

  expect(escrituras(), "pedidos que escriben en el servidor").toEqual([])
})
