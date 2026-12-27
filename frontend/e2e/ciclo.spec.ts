/*
  El ciclo de compra entero, como lo haria una persona (openspec
  recorrido-completo-probado). No usa cuenta ni sube fotos: corre igual contra
  produccion. Verifica textos y relaciones, no precios, porque cambian cada dia.
*/
import { expect, test } from "@playwright/test"
import { elegirZona, revisarPantalla } from "./comun"
import { Vigia } from "./estricto"
import { tarjetaDelRecorrido } from "./promo"
import { vigilarEscrituras } from "./sin-escrituras"

const MONTO = "$ 60.000"

test("ciclo de compra de punta a punta", async ({ page, request }) => {
  const vigia = new Vigia(page)
  const escrituras = vigilarEscrituras(page)
  const tarjeta = await tarjetaDelRecorrido(request)

  await test.step("1. elegir una zona", async () => {
    await page.goto("/")
    // La primera vez en el celular, la pagina empieza con la bienvenida.
    const bienvenida = page.getByRole("region", { name: "Bienvenida a Changuito" })
    await revisarPantalla(vigia, "Bienvenida")
    await bienvenida.getByRole("button", { name: "Saltar" }).click()
    await expect(bienvenida).toHaveCount(0)
    await revisarPantalla(vigia, "Portada sin zona")
    await elegirZona(page)
    await revisarPantalla(vigia, "Portada con zona")
  })

  await test.step("1b. la promo destacada y todo lo de un súper", async () => {
    const promos = page.getByRole("region", { name: "Promos por supermercado" })
    await expect(promos.getByRole("group", { name: /^Mejores promos de/ })).toBeVisible()
    await expect(promos.getByRole("button", { name: /^Agrega(r|da)$/ })).toBeInViewport()
    await page.getByRole("link", { name: /^Ver todo lo de/ }).click()
    // En el celular, Ofertas con ese súper elegido (openspec ofertas-en-una-pantalla).
    await expect(page.getByRole("heading", { level: 1, name: "Ofertas" })).toBeVisible()
    await expect(page.getByRole("button", { name: /Cambiar de sucursal/ })).toBeVisible()
    await revisarPantalla(vigia, "Todo lo de un súper")
    await page.locator("[data-gondola] [data-oferta]").first().click()
    await expect(page.getByRole("dialog").getByRole("button", { name: /Avisame/ })).toBeVisible()
  })

  await test.step("2. armar una lista escribiendo 5 productos", async () => {
    await page.goto("/lista")
    await revisarPantalla(vigia, "Mi compra vacia")
    await page.getByRole("button", { name: /Yerba, leche, jabón/ }).click()
    await revisarPantalla(vigia, "Buscar sin nada escrito")
    await page.getByRole("searchbox", { name: "Buscar un producto" }).fill("leche, fideos, yerba, aceite, arroz")
    await page.getByRole("button", { name: "Anotar los 5 productos" }).click()
    await expect(page.getByText("Anotamos 5 cosas")).toBeVisible()
  })

  const donde = page.getByRole("dialog", { name: "¿Dónde la comprás?" })

  await test.step("3. ver dónde conviene la compra", async () => {
    const respuesta = page.getByRole("button", { name: /Te conviene \S.*\$\s?[\d.]+/ })
    await expect(respuesta).toBeVisible()
    await revisarPantalla(vigia, "Mi compra con la comparacion")
    await respuesta.click()
    await expect(donde).toBeVisible()
    await revisarPantalla(vigia, "Dónde la comprás")
  })

  await test.step("4. ver con qué tarjeta pagar", async (paso) => {
    paso.skip(!tarjeta, "ninguna promo bancaria con reintegro valió en lo que va del mes")
    await donde.getByRole("button", { name: "Marcar", exact: true }).click()
    const mias = page.getByRole("group", { name: "Mis tarjetas" })
    await mias.getByRole("button", { name: tarjeta!.entidad, exact: true }).click()
    await revisarPantalla(vigia, "Mis tarjetas")
    await mias.getByRole("button", { name: "Listo" }).click()
    await expect(donde.getByText("Calculado con tus tarjetas")).toBeVisible()
    // Hoy o el dia de la semana que valga: Mi compra nombra la tarjeta.
    await expect(donde.getByText(tarjeta!.entidad).first()).toBeVisible()
    await revisarPantalla(vigia, "Mi compra con tarjeta")
  })

  await test.step("4b. en el súper: tachar, volver y seguir", async () => {
    await page.goto("/lista?super=1")
    const primero = page.getByRole("checkbox").first()
    await primero.click()
    await expect(primero).toBeChecked()
    await revisarPantalla(vigia, "En el súper")
    await page.getByRole("button", { name: "Atrás" }).click()
    await expect(page.getByRole("button", { name: /Seguir en el súper/ })).toBeVisible()
  })

  await test.step("5. anotar el gasto con el medio de pago", async () => {
    await page.goto("/gastos")
    await revisarPantalla(vigia, "Mis gastos vacio")
    await page.getByRole("button", { name: /Anotar.*(monto|a mano)/i }).first().click()
    await page.getByLabel("¿Dónde o en qué?").fill(tarjeta?.cadena ?? "Coto")
    if (tarjeta) await page.getByLabel("Fecha").fill(tarjeta.fecha)
    await page.getByLabel("Monto").fill("60000")
    if (tarjeta) await page.getByLabel("¿Con qué pagaste? (opcional)").selectOption(tarjeta.entidad)
    await revisarPantalla(vigia, "Anotar un gasto")
    await page.getByRole("button", { name: "Guardar" }).click()
    await expect(page.getByRole("region", { name: "Resumen del mes" })).toContainText(MONTO)
    await revisarPantalla(vigia, "Mis gastos con el gasto")
  })

  await test.step("6. ver el reintegro pendiente y marcarlo", async (paso) => {
    paso.skip(!tarjeta, "sin promo con reintegro no hay reintegro que esperar")
    await page.getByRole("button", { name: /Te tienen que devolver/ }).click()
    const reintegros = page.getByRole("region", { name: "Te tienen que devolver" })
    await expect(reintegros).toContainText(tarjeta!.entidad)
    await expect(reintegros).not.toContainText("Ya te llegó.")
    await reintegros.getByRole("button", { name: "Ya me llegó" }).click()
    await expect(reintegros).toContainText("Ya te llegó.")
    await revisarPantalla(vigia, "Reintegro marcado")
    await page.getByRole("dialog").getByRole("button", { name: "Cerrar" }).click()
  })

  await test.step("7. cargar un presupuesto y verlo", async () => {
    await page.locator("summary").filter({ hasText: "Gastos fijos, rubros y presupuesto" }).click()
    await page.getByRole("button", { name: "Ponerte un presupuesto para el mes" }).click()
    await page.getByLabel("Presupuesto del mes").and(page.locator("input")).fill("300000")
    await page.getByRole("button", { name: "Guardar" }).click()
    await expect(page.getByText("20% de tu presupuesto de")).toBeVisible()
    await expect(page.getByText(/Te quedan \$\s?240\.000/)).toBeVisible()
    await revisarPantalla(vigia, "Presupuesto")
  })

  await test.step("8. anotar una compra en 6 cuotas y verla en los meses", async () => {
    await page.goto("/tarjeta")
    await revisarPantalla(vigia, "Tarjeta vacia")
    await page.getByRole("button", { name: "Cargar mi tarjeta" }).click()
    await revisarPantalla(vigia, "Tarjeta, la primera")
    await page.getByLabel("¿Cómo le decís a tu tarjeta?").fill("Visa de prueba")
    await page.getByRole("button", { name: "Agregar mi tarjeta" }).click()
    await page.getByRole("button", { name: "Anotar una compra" }).click()
    await page.getByLabel("¿Dónde o qué compraste?").fill("Heladera")
    await page.getByLabel("Monto total").fill("600000")
    await page.getByRole("dialog").getByLabel("Cuotas").selectOption("6")
    await revisarPantalla(vigia, "Anotar un consumo")
    await page.getByRole("button", { name: "Guardar" }).click()
    const meses = page.getByRole("list", { name: "Meses" })
    await expect(meses.getByRole("button", { name: /100\.000/ })).toHaveCount(6)
    const cuotas = page.getByRole("list", { name: /^Cuotas de/ })
    await expect(cuotas).toContainText("Heladera")
    await expect(cuotas).toContainText("cuota 1 de 6")
    await revisarPantalla(vigia, "Tarjetas con la compra")
  })

  expect(escrituras(), "pedidos que escriben en el servidor").toEqual([])
})
