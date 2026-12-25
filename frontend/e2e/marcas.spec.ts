/*
  La seccion real de Comunidad (openspec comunidad-con-marcas-reales): buscar,
  seguir, Siguiendo, abrir una marca, sumar un producto, pedir un desafio y
  volver. La API se contesta aca, con datos fijos: no toca la nube.
*/
import { expect, test } from "@playwright/test"
import { PRODUCCION, revisarPantalla } from "./comun"
import { Vigia } from "./estricto"

test.skip(PRODUCCION && !process.env.E2E_COMUNIDAD, "la seccion esta oculta en produccion")

const MARCAS = {
  rubros: ["Desayuno", "Lácteos"],
  marcas: [
    ["playadito", "Playadito", 0, "7790000000001", 1],
    ["laserenisima", "La Serenísima", 1, "7790000000002", 1],
  ],
  pared: ["playadito", "laserenisima"],
}
const OFERTA = {
  id_producto: "7790000000003", nombre: "Manteca", descripcion: "Manteca", cadena: "Dia", sucursal: "Centro", direccion: "Calle 1",
  precio_lista: 2000, precio_promo: 1500, descuento_pct: 25, distancia_km: 0.4, requiere_compra_multiple: false, latitud: -34.6, longitud: -58.4,
}

test("recorrido de las marcas", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("changuito.zona", JSON.stringify("AR-C:Almagro")))
  // Solo lo que va a la API: /src/api/ es codigo de la app.
  await page.route(/127\.0\.0\.1:\d+\/api\//, (ruta) => {
    const camino = new URL(ruta.request().url()).pathname
    if (camino.endsWith("/api/marcas")) return ruta.fulfill({ json: MARCAS })
    if (camino.endsWith("/marcas/ofertas")) {
      const pedidas = (ruta.request().postDataJSON() as { marcas?: string[] }).marcas
      return ruta.fulfill({
        json: pedidas
          ? { radio_km: 3, marcas: { laserenisima: { ofertas: 1, mejor: OFERTA } }, lista: [OFERTA] }
          : { radio_km: 3, cuantas: { laserenisima: 1 } },
      })
    }
    if (camino.endsWith("/marcas/laserenisima"))
      return ruta.fulfill({
        json: { id: "laserenisima", nombre: "La Serenísima", rubro: "Lácteos", producto: "7790000000002", pedible: true, total: 1, productos: [{ id_producto: "7790000000002", nombre: "Crema", precios: [["Dia", 900]] }] },
      })
    if (camino.endsWith("/zonas"))
      return ruta.fulfill({ json: [{ nombre: "Almagro", provincia: "AR-C", tipo: "barrio", latitud: -34.6, longitud: -58.4, cadenas: ["Dia"] }] })
    if (camino.includes("/fotos/")) return ruta.fulfill({ status: 404, body: "" })
    return ruta.fulfill({ json: { activo: false, activas: false, fotos: false, ok: true } })
  })
  const vigia = new Vigia(page)
  const solapa = (nombre: string) => page.getByRole("tab", { name: nombre })
  const pantalla = page.getByRole("dialog").last()

  await test.step("tocar la pared abre una marca, y volver deja la pantalla a la misma altura", async () => {
    await page.goto("/comunidad")
    await page.getByRole("button", { name: "Frenar la pared" }).click()
    await page.evaluate(() => window.scrollTo(0, 60))
    const caja = (await page.locator(".mar-pared canvas").boundingBox())!
    // El corrimiento depende de cuanto anduvo: se prueba al lado si cae en un hueco.
    for (const dx of [0, 40, -60]) {
      await page.mouse.click(caja.x + caja.width / 2 + dx, caja.y + caja.height * 0.32)
      if (page.url().includes("/marca/")) break
    }
    await expect(page).toHaveURL(/\/comunidad\/marca\//)
    await pantalla.getByRole("button", { name: "Volver" }).click()
    await expect(page.getByRole("dialog")).toHaveCount(0)
    expect(await page.evaluate(() => window.scrollY)).toBe(60)
  })

  await test.step("buscar y seguir", async () => {
    await page.goto("/comunidad")
    await expect(page.getByRole("heading", { name: "¿Cuáles son tus marcas?" })).toBeInViewport()
    await page.getByRole("searchbox", { name: "Buscar una marca" }).fill("serenisima")
    await expect(page.locator(".grilla .marca")).toHaveCount(1)
    await page.getByRole("button", { name: "Seguir a La Serenísima" }).click()
    await revisarPantalla(vigia, "Comunidad, marcas")
  })

  await test.step("Siguiendo y la pagina de la marca", async () => {
    await solapa("Siguiendo").click()
    await expect(page.getByText("Una de tus marcas tiene ofertas cerca")).toBeVisible()
    await page.getByRole("list", { name: "Marcas que seguís" }).getByRole("button", { name: /^La Serenísima/ }).click()
    await expect(pantalla.getByRole("heading", { name: "En oferta cerca" })).toBeVisible()
    await pantalla.getByRole("button", { name: /^Sumar .*a Mi compra/ }).first().click()
    await expect(page.locator(".mar-dicho")).toHaveText("Sumado a Mi compra")
    await revisarPantalla(vigia, "Pagina de una marca")
    await pantalla.getByRole("button", { name: "Volver" }).click()
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(solapa("Siguiendo")).toHaveAttribute("aria-selected", "true")
  })

  await test.step("pedir un desafio", async () => {
    // Cargada de nuevo: despues de revisar la pantalla de la marca con las reglas, el Chromium
    // con emulacion de celular a veces deja de acertar los toques en el panel (sin reglas no pasa).
    await page.goto("/comunidad?v=desafios")
    const pedir = page.locator(".pedir button", { hasText: "Playadito" })
    // Al medio: en un borde queda debajo de las solapas o de la barra, que van fijas.
    await pedir.evaluate((e) => e.scrollIntoView({ block: "center" }))
    await pedir.click()
    await expect(page.getByText("Anotamos tu pedido a Playadito")).toBeVisible()
    await revisarPantalla(vigia, "Comunidad, desafios")
  })
})
