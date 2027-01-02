/*
  El aviso de promo bancaria (openspec aviso-de-promo-bancaria): marcar bancos,
  activar, recibir, abrir la promo, sacar un super y apagar. El servicio de
  avisos es simulado (api/servidor_e2e.py) y el telefono tambien: ningun
  navegador de prueba tiene avisos de verdad.
*/
import { expect, test, type Page } from "@playwright/test"
import { API, elegirZona, hoy, PRODUCCION, revisarPantalla } from "./comun"
import { Vigia } from "./estricto"

/** Notification, PushManager y el service worker de mentira, con lo que dura entre paginas en localStorage. */
export async function telefonoSimulado(page: Page, direccion: string) {
  await page.addInitScript((direccion) => {
    const anotar = (clave: string, valor: string | null) => (valor === null ? localStorage.removeItem(clave) : localStorage.setItem(clave, valor))
    const Aviso = {
      get permission() {
        return localStorage.getItem("e2e.permiso") ?? "default"
      },
      requestPermission: async () => {
        anotar("e2e.pedidos-de-permiso", String(Number(localStorage.getItem("e2e.pedidos-de-permiso") ?? 0) + 1))
        anotar("e2e.permiso", "granted")
        return "granted"
      },
    }
    const suscripcion = () => ({
      endpoint: direccion,
      toJSON: () => ({ endpoint: direccion, keys: { p256dh: "B".repeat(87), auth: "a".repeat(22) } }),
      unsubscribe: async () => (anotar("e2e.anotado", null), true),
    })
    const registro = {
      pushManager: {
        getSubscription: async () => (localStorage.getItem("e2e.anotado") ? suscripcion() : null),
        subscribe: async () => (anotar("e2e.anotado", "1"), suscripcion()),
      },
    }
    const trabajador = Object.assign(new EventTarget(), {
      register: async () => registro,
      getRegistration: async () => registro,
      ready: Promise.resolve(registro),
    })
    Object.defineProperty(window, "Notification", { configurable: true, value: Aviso })
    Object.defineProperty(window, "PushManager", { configurable: true, value: class {} })
    Object.defineProperty(Navigator.prototype, "serviceWorker", { configurable: true, get: () => trabajador })
    // El iPhone de la prueba entra desde el icono, con un iOS que tiene avisos.
    Object.defineProperty(Navigator.prototype, "standalone", { configurable: true, get: () => true })
    const ua = navigator.userAgent.replace(/OS \d+_\d+(_\d+)?/, "OS 18_7")
    Object.defineProperty(Navigator.prototype, "userAgent", { configurable: true, get: () => ua })
  }, direccion)
}

test.skip(PRODUCCION, "el servicio de avisos simulado es solo local")

test("activar el aviso, recibirlo, abrir la promo, sacar un súper y apagarlo", async ({ page, request }, info) => {
  const direccion = `https://web.push.apple.com/e2e-${info.project.name}`
  const guardado = async () => (await (await request.get(`${API}/e2e/avisos/guardado`, { params: { direccion } })).json()).guardado
  const promos = await (await request.get(`${API}/e2e/avisos/promos`)).json()
  await page.route("**/api/promos-bancarias", (r) => r.fulfill({ json: promos }))
  await telefonoSimulado(page, direccion)
  const vigia = new Vigia(page)

  // Las 8 de la mañana: a la hora que corra, el aviso de hoy todavía no salió.
  await page.clock.setFixedTime(`${hoy()}T08:00:00-03:00`)
  await page.goto("/#probar-cuentas")
  await page.getByRole("region", { name: "Bienvenida a Changuito" }).getByRole("button", { name: "Saltar" }).click()
  await elegirZona(page)

  const linea = page.locator("[data-linea-de-aviso]")
  await expect(linea).toContainText("¿Con qué pagás?")
  await revisarPantalla(vigia, "Inicio, sin bancos")
  await linea.getByRole("button", { name: "Elegir" }).click()
  const hoja = page.getByRole("dialog")
  await hoja.getByRole("button", { name: "MODO" }).click()
  await hoja.getByRole("button", { name: "Seguir" }).click()
  await expect(hoja).toContainText("Para avisarte guardamos tus bancos")
  await revisarPantalla(vigia, "Hoja para activar")
  expect(await guardado(), "nada se guarda antes de activar").toBeNull()
  await hoja.getByRole("button", { name: "Activar el aviso" }).click()
  await expect(hoja).toBeHidden()
  await expect(linea).toContainText("Te avisamos hoy a las 9")
  await expect(linea).toContainText("En Día con MODO")
  await revisarPantalla(vigia, "Inicio, con el aviso prendido")
  expect(await guardado()).toMatchObject({ bancos: ["MODO"], dia: null })

  // La tarea programada dispara el envio; dos veces llega uno solo.
  const disparar = async (token: string) => request.post(`${API}/avisos/enviar`, { headers: { Authorization: `Bearer ${token}` } })
  expect((await disparar("otro")).status()).toBe(401)
  expect((await disparar("tarea-de-prueba")).ok()).toBeTruthy()
  expect((await disparar("tarea-de-prueba")).ok()).toBeTruthy()
  const enviados: { direccion: string; datos: string }[] = await (await request.get(`${API}/e2e/avisos/enviados`)).json()
  const mios = enviados.filter((e) => e.direccion === direccion)
  expect(mios).toHaveLength(1)
  const aviso = JSON.parse(mios[0].datos) as { titulo: string; url: string }
  expect(aviso.titulo).toBe("Hoy, 25 % en Día con MODO")

  // Con la app cerrada, tocarlo abre la direccion del aviso.
  await page.goto(aviso.url)
  const promo = page.getByRole("dialog", { name: "La promo de hoy" })
  await expect(promo).toContainText("en Día")
  await expect(promo).toContainText("por semana")
  await revisarPantalla(vigia, "La promo del aviso")
  await promo.getByRole("button", { name: "Armar la compra en Día" }).click()
  await expect(page.getByRole("heading", { level: 1, name: "¿Qué falta en casa?" })).toBeVisible()
  await expect(page).toHaveURL(/\/lista\?zona=/)

  // Con la app abierta, el service worker le pide que vaya.
  await page.evaluate((url) => navigator.serviceWorker.dispatchEvent(new MessageEvent("message", { data: { tipo: "abrir-aviso", url } })), aviso.url)
  await expect(promo).toBeVisible()
  await promo.getByRole("button", { name: "No compro en Día" }).click()
  const ajustes = page.getByRole("dialog")
  await expect(ajustes).toContainText("Carrefour")
  await revisarPantalla(vigia, "Ajustes del aviso")
  await expect.poll(async () => (await guardado())?.cadenas).not.toContain("Dia")

  await ajustes.getByRole("button", { name: "Apagar el aviso y borrar lo guardado" }).click()
  await expect.poll(guardado).toBeNull()
  await expect(linea.getByRole("button", { name: "Avisame" })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem("e2e.pedidos-de-permiso")), "un solo pedido de permiso").toBe("1")
})
