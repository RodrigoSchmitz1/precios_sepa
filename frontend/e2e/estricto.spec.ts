/* Que cada regla estricta falle y nombre al culpable, sobre una pagina que las viola a proposito. */
import { expect, test } from "@playwright/test"
import { Vigia } from "./estricto"

const PAGINA = (cuerpo: string) => `<!doctype html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Prueba</title></head>
<body style="margin:0"><main><h1>Prueba</h1>${cuerpo}</main></body></html>`

async function problemasDe(page: import("@playwright/test").Page, cuerpo: string) {
  await page.route("http://prueba.test/**", (ruta) =>
    ruta.request().url().endsWith("/falta")
      ? ruta.fulfill({ status: 404, body: "no" })
      : ruta.fulfill({ contentType: "text/html; charset=utf-8", body: PAGINA(cuerpo) }),
  )
  const vigia = new Vigia(page)
  await page.goto("http://prueba.test/")
  return vigia.problemas("Prueba")
}

test.describe("reglas estrictas", () => {
  test("una pagina sana no tiene problemas", async ({ page }) => {
    expect(await problemasDe(page, '<button style="width:100px;height:44px">Guardar</button>')).toEqual([])
  })

  const violaciones: [string, string, RegExp][] = [
    ["un error en la consola", "<script>console.error('se rompio algo')</script>", /consola: se rompio algo/],
    ["una respuesta mala", "<script>fetch('/falta')</script>", /respuesta: 404 GET http:\/\/prueba\.test\/falta/],
    ["un elemento ancho", '<div id="ancho" style="width:900px">muy ancho</div>', /mas ancho que la pantalla.*<div#ancho>/],
    ["un boton de 20 px", '<button style="height:20px;width:80px;padding:0;border:0">Borrar</button>', /control de 80 x 20 px.*"Borrar"/],
    ["una violacion de axe", '<img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" width="40" height="40">', /accesibilidad \(critical\) image-alt/],
  ]
  for (const [caso, cuerpo, esperado] of violaciones) {
    test(`falla con ${caso} y lo nombra`, async ({ page }) => {
      const problemas = await problemasDe(page, cuerpo)
      expect(problemas.join("\n")).toMatch(esperado)
      expect(problemas.every((p) => p.startsWith("[Prueba] "))).toBe(true)
    })
  }
})
