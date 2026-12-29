/*
  Un recorrido sin cuenta no puede escribir en el servidor. Estos son los unicos
  POST que solo leen (mandan la lista en el cuerpo); cualquier otro pedido que
  no sea GET es una falla (spec "Modo contra produccion sin efectos").
*/
import type { Page } from "@playwright/test"

const POST_QUE_SOLO_LEEN = [
  "/mismo-producto/interpretar",
  "/mismo-producto/lista",
  "/mismo-producto/lista/donde-comprar",
  "/mismo-producto/parecidos",
  "/mismo-producto/sugeridos",
  "/promos/lista",
  "/promos/productos",
  "/promos/sucursales",
  "/carrito",
  "/canasta-personalizada/por-cadena",
]

export function vigilarEscrituras(page: Page): () => string[] {
  const malos: string[] = []
  page.on("request", (pedido) => {
    if (["GET", "HEAD", "OPTIONS"].includes(pedido.method())) return
    const { pathname } = new URL(pedido.url())
    if (!pathname.startsWith("/api/")) return
    if (pedido.method() === "POST" && POST_QUE_SOLO_LEEN.includes(pathname.slice(4))) return
    malos.push(`${pedido.method()} ${pathname}`)
  })
  return () => malos
}
