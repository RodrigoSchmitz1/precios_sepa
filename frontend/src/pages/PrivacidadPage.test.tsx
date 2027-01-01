// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { expect, it, vi } from "vitest";
import PrivacidadPage from "./PrivacidadPage";

/* Privacidad (openspec pagina-de-privacidad). */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it("dice quién es el responsable, el contacto, adónde van las fotos y la leyenda de la AAIP", () => {
  const contenedor = document.createElement("div");
  const raiz = createRoot(contenedor);
  act(() => raiz.render(<MemoryRouter><PrivacidadPage /></MemoryRouter>));
  const t = contenedor.textContent ?? "";
  expect(t).toContain("Rodrigo Schmitz");
  expect(contenedor.querySelector('a[href="mailto:rodri.schmitz@gmail.com"]')).toBeTruthy();
  expect(t).toContain("Google Gemini");
  expect(t).toContain("Estados Unidos");
  // arreglos-del-consejo: lo exacto sobre la foto.
  expect(t).toContain("Changuito no la guarda");
  // app-nativa: la app trata las fotos como el sitio.
  expect(t).toContain("En la app de Android las fotos se tratan igual que en el sitio");
  expect(t).not.toContain("en ningún lado");
  expect(t).toContain("30 días");
  expect(t).toContain("Órgano de Control de la Ley N° 25.326");
  expect(t).toContain("todavía no está activa");
  act(() => raiz.unmount());
});

it("dice qué pasa con la voz al dictar la lista (openspec dictar-la-lista)", () => {
  const contenedor = document.createElement("div");
  const raiz = createRoot(contenedor);
  act(() => raiz.render(<MemoryRouter><PrivacidadPage /></MemoryRouter>));
  const dictado = contenedor.querySelector("#dictado")?.textContent ?? "";
  expect(dictado).toContain("Chrome usa servidores de Google y Safari los de Apple");
  expect(dictado).toContain("Changuito no recibe ni guarda audio: recibe solo el texto");
  expect(dictado).toContain("mientras el botón está rojo");
  act(() => raiz.unmount());
});

it("dice qué recibe el súper y qué ven los demás del hogar (openspec terminar-la-compra)", () => {
  const contenedor = document.createElement("div");
  const raiz = createRoot(contenedor);
  act(() => raiz.render(<MemoryRouter><PrivacidadPage /></MemoryRouter>));
  const t = contenedor.textContent ?? "";
  expect(t).toContain("sin tu nombre ni tu cuenta");
  expect(t).toContain("lo recibe el súper");
  expect(t).toContain("quién pidió cada producto");
  act(() => raiz.unmount());
});

it("tiene las secciones de la cuenta y de los estudios, y dice que todavía no están activas mientras el interruptor esté apagado", () => {
  const contenedor = document.createElement("div");
  const raiz = createRoot(contenedor);
  act(() => raiz.render(<MemoryRouter><PrivacidadPage /></MemoryRouter>));
  const cuenta = contenedor.querySelector("#cuenta")?.textContent ?? "";
  expect(cuenta).toContain("Tu cuenta y tu hogar");
  expect(cuenta).toContain("Sin cuenta, tus gastos no salen de tu teléfono");
  expect(cuenta).toContain("solo los ven vos y los miembros de tu hogar");
  expect(cuenta).toContain("tu nombre, tu mail y un identificador");
  expect(cuenta).toContain("Google Cloud, en Estados Unidos");
  expect(cuenta).toContain("menos de 30 días");
  expect(cuenta).toContain("2 años");
  expect(cuenta).toContain("sacar a otro o borrar el hogar");
  expect(cuenta).toContain("todavía no está activa");
  const estudios = contenedor.querySelector("#estudios")?.textContent ?? "";
  expect(estudios).toContain("es opcional");
  expect(estudios).toContain("retirar");
  expect(estudios).toContain("solo informes agregados");
  expect(estudios).toContain("mínimo de hogares");
  expect(estudios).toContain("la fecha y la versión del texto");
  expect(estudios).toContain("todavía no está activa");
  expect(contenedor.textContent).not.toContain("Changuito no tiene cuentas");
  act(() => raiz.unmount());
});

it("dice que los consumos con tarjeta quedan solo en el teléfono y que no se pide el número (tarjeta-de-credito)", () => {
  const contenedor = document.createElement("div");
  const raiz = createRoot(contenedor);
  act(() => raiz.render(<MemoryRouter><PrivacidadPage /></MemoryRouter>));
  const tarjeta = contenedor.querySelector("#tarjeta")?.textContent ?? "";
  expect(tarjeta).toContain("quedan solo en este teléfono");
  expect(tarjeta).toContain("No te pedimos el número de la tarjeta");
  expect(tarjeta).toContain("Sumar a Mis gastos");
  act(() => raiz.unmount());
});

it("explica qué se guarda de un gasto especial, quién lo ve y cuándo se borra (gasto-especial)", () => {
  const contenedor = document.createElement("div");
  const raiz = createRoot(contenedor);
  act(() => raiz.render(<MemoryRouter><PrivacidadPage /></MemoryRouter>));
  const t = contenedor.querySelector("#especiales")?.textContent ?? "";
  expect(t).toContain("nombres de los participantes");
  expect(t).toContain("Firestore de Google, en Estados Unidos");
  expect(t).toContain("cualquiera que tenga el link");
  expect(t).toContain("No te pedimos cuenta, mail ni teléfono");
  expect(t).toContain("180 días");
  expect(t).toContain("todavía no está activa");
  act(() => raiz.unmount());
});

it("dice qué se guarda de la lista con cuenta (openspec lista-compartida-en-vivo)", () => {
  const contenedor = document.createElement("div");
  const raiz = createRoot(contenedor);
  act(() => raiz.render(<MemoryRouter><PrivacidadPage /></MemoryRouter>));
  const cuenta = contenedor.querySelector("#cuenta")?.textContent ?? "";
  expect(cuenta).toContain("tu lista del súper también se guarda en el servidor");
  expect(cuenta).toContain("quién lo cambió por última vez");
  expect(cuenta).toContain("La ven y la cambian los miembros de tu hogar");
  expect(cuenta).toContain("Sin cuenta, la lista queda solo en tu navegador");
  act(() => raiz.unmount());
});

it("dice que Tu mes se calcula en el teléfono y no se comparte (openspec socios-fundadores)", () => {
  const contenedor = document.createElement("div");
  const raiz = createRoot(contenedor);
  act(() => raiz.render(<MemoryRouter><PrivacidadPage /></MemoryRouter>));
  const historial = contenedor.querySelector("#tu-mes")?.textContent ?? "";
  expect(historial).toContain("se calcula en tu teléfono");
  expect(historial).toContain("no se comparte con nadie");
  act(() => raiz.unmount());
});

it("dice qué se guarda de cada ticket y cómo borrarlo (openspec ahorro-por-ticket)", () => {
  const contenedor = document.createElement("div");
  const raiz = createRoot(contenedor);
  act(() => raiz.render(<MemoryRouter><PrivacidadPage /></MemoryRouter>));
  const historial = contenedor.querySelector("#tu-mes")?.textContent ?? "";
  expect(historial).toContain("Con cada ticket se guarda");
  expect(historial).toContain("se borra al borrar el gasto");
  act(() => raiz.unmount());
});

it("dice que guarda un pedido de desafío y qué viaja de las marcas (comunidad-con-marcas-reales)", () => {
  const contenedor = document.createElement("div");
  const raiz = createRoot(contenedor);
  act(() => raiz.render(<MemoryRouter><PrivacidadPage /></MemoryRouter>));
  const marcas = contenedor.querySelector("#marcas")?.textContent ?? "";
  expect(marcas).toContain("guardamos la marca, la fecha y un número al azar");
  expect(marcas).toContain("cuánta gente lo pidió");
  expect(marcas).toContain("Para deshacerlo");
  act(() => raiz.unmount());
});

it("con Comunidad apagada dice que todavía no está activa", async () => {
  vi.resetModules();
  vi.doMock("../utils/comunidad", () => ({ COMUNIDAD_VISIBLE: false, COMUNIDAD_DEMO: false }));
  const { default: Apagada } = await import("./PrivacidadPage");
  const contenedor = document.createElement("div");
  const raiz = createRoot(contenedor);
  act(() => raiz.render(<MemoryRouter><Apagada /></MemoryRouter>));
  expect(contenedor.querySelector("#marcas")?.textContent).toContain("Comunidad todavía no está activa");
  act(() => raiz.unmount());
  vi.doUnmock("../utils/comunidad");
});

it("cinco toques en el título de la cuenta ofrecen la prueba en este teléfono, sin salir del ícono", () => {
  window.localStorage.clear();
  const ir = vi.fn();
  vi.stubGlobal("location", { ...window.location, hash: "", assign: ir });
  const contenedor = document.createElement("div");
  const raiz = createRoot(contenedor);
  document.body.appendChild(contenedor);
  act(() => raiz.render(<MemoryRouter><PrivacidadPage /></MemoryRouter>));
  const titulo = contenedor.querySelector<HTMLElement>("#cuenta h2")!;
  act(() => { for (let i = 0; i < 4; i++) titulo.click(); });
  expect(ir).not.toHaveBeenCalled();
  act(() => titulo.click());
  expect(ir).toHaveBeenCalledWith("/gastos#cuenta");
  expect(Object.keys(window.localStorage)).toHaveLength(1);
  act(() => raiz.unmount());
  contenedor.remove();
  vi.unstubAllGlobals();
});

it("dice qué se guarda del aviso de promo bancaria y que todavía no está activo (openspec aviso-de-promo-bancaria)", () => {
  const contenedor = document.createElement("div");
  const raiz = createRoot(contenedor);
  act(() => raiz.render(<MemoryRouter><PrivacidadPage /></MemoryRouter>));
  const aviso = (contenedor.querySelector("#aviso-de-promo")?.textContent ?? "").replace(/\s+/g, " ");
  for (const parte of ["bancos", "súper", "Estados Unidos", "180 días", "cifrado", "todavía no está activ"]) expect(aviso).toContain(parte);
  act(() => raiz.unmount());
});
