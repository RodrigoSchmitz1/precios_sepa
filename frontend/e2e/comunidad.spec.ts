/*
  Comunidad de punta a punta (openspec comunidad-como-red-social): pared, video,
  desafio, sumar, seguir y aviso, con las reglas estrictas en cada pantalla. No
  usa la API: se contesta apagado. En produccion la seccion no existe.
*/
import { expect, test } from "@playwright/test"
import { PRODUCCION, revisarPantalla } from "./comun"
import { Vigia } from "./estricto"

test.skip(PRODUCCION && !process.env.E2E_COMUNIDAD, "la seccion esta oculta en produccion")

test("recorrido de Comunidad", async ({ page }) => {
  await page.route(/127\.0\.0\.1:\d+\/api\//, (ruta) => ruta.fulfill({ json: { activo: false, fotos: false } }))
  const vigia = new Vigia(page)
  const solapa = (nombre: string) => page.getByRole("tab", { name: nombre })
  const pantalla = page.getByRole("dialog").last()
  const volver = () => pantalla.getByRole("button", { name: "Volver" }).click()

  await test.step("la pared y Para vos", async () => {
    await page.goto("/comunidad/demo")
    await expect(page.getByRole("heading", { name: "Las marcas te eligen" })).toBeInViewport()
    await expect(page.getByText("Ejemplo", { exact: true }).first()).toBeInViewport()
    // Sin animacion de entrada: las solapas estan en su lugar desde el comienzo (no heredan otras clases de la app).
    expect(await page.locator(".com-principal *").evaluateAll((els) => els.filter((e) => getComputedStyle(e).animationName !== "none").length)).toBe(0)
    await expect(solapa("Para vos")).toBeInViewport()
    await page.waitForTimeout(1500)
    await revisarPantalla(vigia, "Comunidad, para vos")
  })

  await test.step("tocar la pared abre un perfil; arrastrar de costado, no", async () => {
    await page.getByRole("button", { name: "Frenar la pared" }).click()
    const caja = (await page.locator(".com-pared canvas").boundingBox())!
    const x = caja.x + caja.width / 2 + 40
    const y = caja.y + caja.height * 0.32
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x - 120, y, { steps: 6 })
    await page.mouse.up()
    expect(new URL(page.url()).pathname).toBe("/comunidad/demo")
    // El corrimiento depende de cuanto anduvo: se prueba al lado si cae en un hueco.
    for (const dx of [0, 30, -60]) {
      await page.mouse.click(x + dx, y)
      if (page.url().includes("/persona/")) break
    }
    await expect(page).toHaveURL(/\/comunidad\/demo\/persona\/\d+/)
    await expect(pantalla.getByRole("heading", { level: 2 })).toBeVisible()
    await page.waitForTimeout(600)
    await revisarPantalla(vigia, "Perfil de una persona")
    await volver()
    await expect(page.getByRole("dialog")).toHaveCount(0)
  })

  await test.step("un video", async () => {
    await page.getByRole("button", { name: /Mate en la sierra/ }).click()
    await pantalla.getByRole("button", { name: /^Me gusta/ }).click()
    await expect(pantalla.getByRole("button", { name: "Me gusta, 213" })).toBeVisible()
    await page.waitForTimeout(600)
    await revisarPantalla(vigia, "Publicacion")
    await volver()
    await expect(page.getByRole("dialog")).toHaveCount(0)
  })

  await test.step("un desafio y sumar un video", async () => {
    await solapa("Desafíos").click()
    const tarjeta = page.getByRole("button", { name: /Un año de yerba/ })
    await tarjeta.scrollIntoViewIfNeeded()
    await revisarPantalla(vigia, "Desafios")
    const altura = await page.evaluate(() => window.scrollY)
    await tarjeta.click({ position: { x: 60, y: 60 } })
    await page.waitForTimeout(600)
    await page.goBack()
    await expect(page.getByRole("dialog")).toHaveCount(0)
    // "Atras" deja la solapa a la misma altura.
    expect(await page.evaluate(() => window.scrollY)).toBe(altura)
    await tarjeta.click({ position: { x: 60, y: 60 } })
    await expect(pantalla.getByText("En qué consiste")).toBeVisible()
    await page.waitForTimeout(1400)
    await revisarPantalla(vigia, "Desafio")
    await pantalla.getByRole("button", { name: "Sumar mi video" }).click()
    await pantalla.getByRole("button", { name: "Publicar" }).click()
    await expect(pantalla.getByRole("alert")).toHaveText("Pegá el link de tu video.")
    await page.waitForTimeout(500)
    await revisarPantalla(vigia, "Sumar mi video")
    await pantalla.getByLabel("Link de Instagram o TikTok").fill("instagram.com/reel/abc")
    await pantalla.getByLabel("Ponele un título").fill("Mate en la plaza")
    await pantalla.getByRole("button", { name: "Publicar" }).click()
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(page.locator(".galeria .pieza").first()).toHaveAccessibleName(/Mate en la plaza.*Ro, Palermo/)
    await page.waitForTimeout(1800)
    await revisarPantalla(vigia, "Video publicado")
  })

  await test.step("seguir y el aviso", async () => {
    await solapa("Siguiendo").click()
    await page.getByRole("button", { name: "Seguir a Yerba Ejemplo" }).click()
    await expect(page.getByRole("list", { name: "Marcas que seguís" })).toContainText("Yerba Ejemplo")
    await page.waitForTimeout(400)
    await revisarPantalla(vigia, "Siguiendo")
    await page.getByRole("button", { name: "Que Lácteos cargue un desafío" }).click()
    await page.getByRole("button", { name: /Lácteos Ejemplo cargó un desafío/ }).click()
    await expect(page).toHaveURL(/\/comunidad\/demo\/desafio\/leche/)
    await page.waitForTimeout(1400)
    await revisarPantalla(vigia, "Desafio desde el aviso")
    await page.goBack()
    await expect(page.getByRole("dialog")).toHaveCount(0)
    await expect(page).toHaveURL(/v=siguiendo/)
  })

  await test.step("una marca y un enlace directo", async () => {
    await page.getByRole("button", { name: /Galletitas Ejemplo.*Sin desafíos/ }).click()
    await expect(pantalla.getByText("En oferta hoy")).toBeVisible()
    await page.waitForTimeout(500)
    await revisarPantalla(vigia, "Marca")
    await page.goto("/comunidad/demo/desafio/yerba")
    await volver()
    await expect(page).toHaveURL(/v=desafios/)
  })
})
