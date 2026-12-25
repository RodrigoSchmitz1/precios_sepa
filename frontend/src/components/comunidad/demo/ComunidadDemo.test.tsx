// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EJEMPLOS, type Ejemplos } from "./ejemplos";
import { olvidarComunidad } from "./memoria";
import { estadoDePuntos } from "../../../api/puntos";
import ComunidadDemo from "./ComunidadDemo";

vi.mock("../../../api/puntos", () => ({ estadoDePuntos: vi.fn() }));

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let contenedor: HTMLDivElement;
let raiz: Root;
let reducido = false;

beforeEach(() => {
  reducido = false;
  olvidarComunidad();
  vi.mocked(estadoDePuntos).mockResolvedValue({ activo: false });
  vi.stubGlobal("matchMedia", (q: string) => ({ matches: reducido && q.includes("reduced-motion"), addEventListener() {}, removeEventListener() {} }));
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  window.scrollTo = () => {};
  contenedor = document.createElement("div");
  document.body.appendChild(contenedor);
  raiz = createRoot(contenedor);
});
afterEach(() => {
  act(() => raiz.unmount());
  contenedor.remove();
  delete (Element.prototype as { animate?: unknown }).animate;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function mostrar(ruta = "/comunidad/demo", ejemplos?: Ejemplos) {
  const router = createMemoryRouter(
    [
      { path: "/comunidad/demo/*", element: <ComunidadDemo ejemplos={ejemplos} /> },
      { path: "*", element: <p>otra</p> },
    ],
    { initialEntries: [ruta] },
  );
  await act(async () => raiz.render(<RouterProvider router={router} />));
  return router;
}

const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const $$ = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)];
const principal = () => $(".com-principal");
const capas = () => $$('[role="dialog"]');
const capa = () => capas().at(-1)!;
const texto = (el: Element = document.body) => el.textContent ?? "";
const boton = (nombre: string | RegExp, dentro: ParentNode = document) =>
  [...dentro.querySelectorAll<HTMLElement>("button,a")].find((b) => {
    const n = b.getAttribute("aria-label") ?? b.textContent ?? "";
    return typeof nombre === "string" ? n === nombre : nombre.test(n);
  })!;
const tocar = async (el: HTMLElement) => act(async () => el.click());
const solapa = (nombre: string) => $$('[role="tab"]').find((t) => texto(t).startsWith(nombre))!;
const volver = () => tocar(boton("Volver", capa()));

function escribir(input: HTMLInputElement, valor: string) {
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, valor);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
async function publicar(link: string, titulo: string) {
  escribir($<HTMLInputElement>("#com-link"), link);
  escribir($<HTMLInputElement>("#com-titulo"), titulo);
  await act(async () => capa().querySelector("form")!.requestSubmit());
}

const conDesafio = (id: string, cambios: object): Ejemplos => ({ ...EJEMPLOS, desafios: EJEMPLOS.desafios.map((d) => (d.id === id ? { ...d, ...cambios } : d)) });

describe("la principal", () => {
  it("dice Ejemplo, y solo tiene publicaciones de personas y la invitacion", async () => {
    await mostrar();
    expect(texto(principal())).toContain("Ejemplo");
    const galeria = $(".galeria");
    expect(galeria.querySelectorAll(".pieza")).toHaveLength(EJEMPLOS.publicaciones.length);
    expect(galeria.querySelectorAll(".naipe,.sigue")).toHaveLength(0);
    expect(boton("Sumá tu video")).toBeTruthy();
    expect(galeria.querySelectorAll(".sello")).toHaveLength(EJEMPLOS.publicaciones.filter((p) => p.elegida).length);
  });

  it("la lista para teclado tiene a las 16 personas y abre el perfil", async () => {
    const router = await mostrar();
    expect($$(".com-pared .lista button")).toHaveLength(16);
    await tocar($$(".com-pared .lista button")[0]);
    expect(router.state.location.pathname).toBe("/comunidad/demo/persona/1");
    expect(capa().getAttribute("aria-label")).toBe("Juli");
  });

  it("frenar la pared cambia el boton; con Reducir movimiento no hay boton", async () => {
    await mostrar();
    await tocar(boton("Frenar la pared"));
    expect(boton("Mover la pared")).toBeTruthy();
    act(() => raiz.unmount());
    reducido = true;
    raiz = createRoot(contenedor);
    await mostrar();
    expect(boton(/la pared$/)).toBeUndefined();
  });

  it("las solapas cambian la direccion y se manejan con las flechas", async () => {
    const router = await mostrar();
    await act(async () => void solapa("Para vos").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })));
    expect(router.state.location.search).toBe("?v=desafios");
    expect(solapa("Desafíos").getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(solapa("Desafíos"));
  });
});

describe("desafios", () => {
  it("una tarjeta por desafio abierto, en orden, sin el cerrado", async () => {
    await mostrar("/comunidad/demo?v=desafios");
    expect($$(".premio").map((p) => p.textContent)).toEqual(["Un año de yerba", "Un kit de cocina", "Una cafetera italiana"]);
    expect($$(".naipe .ejemplo")).toHaveLength(3);
  });

  it("dice Cierra hoy", async () => {
    await mostrar("/comunidad/demo?v=desafios", conDesafio("yerba", { cierraEn: 0 }));
    expect(texto($(".naipe"))).toContain("Cierra hoy");
  });

  it("sin desafios abiertos lo dice", async () => {
    await mostrar("/comunidad/demo?v=desafios", { ...EJEMPLOS, desafios: [] });
    expect(texto($(".nada"))).toContain("No hay desafíos abiertos");
  });

  it("sin haber comprado: ofrece escanear y no sumar", async () => {
    await mostrar("/comunidad/demo/desafio/aceite");
    expect(boton("Escanear el ticket", capa()).getAttribute("href")).toBe("/gastos?cargar=1");
    expect(boton("Sumar mi video", capa())).toBeUndefined();
    expect(texto(capa())).toContain("Marcalo como publicidad");
    expect(texto(capa())).toContain("el premio es entero para vos");
    expect(texto(capa())).toContain("Ejemplo");
  });

  it("si lo compro: dice de que ticket y ofrece sumar", async () => {
    await mostrar("/comunidad/demo/desafio/yerba");
    expect(texto(capa())).toMatch(/Lo dice tu ticket de Carrefour del \d\d\/\d\d/);
    expect(boton("Sumar mi video", capa())).toBeTruthy();
    expect(boton("Escanear el ticket", capa())).toBeUndefined();
  });

  it("cerrado: a quienes eligieron, sin pasos ni botones para participar", async () => {
    await mostrar("/comunidad/demo/desafio/fideos");
    expect(texto(capa())).toContain("Cerrado el");
    expect(texto(capa())).toContain("A quiénes eligieron");
    expect(texto(capa())).toContain("Tomi");
    expect(capa().querySelector(".pasos")).toBeNull();
    expect(boton(/Sumar|Escanear/, capa())).toBeUndefined();
  });

  it("sin videos lo dice", async () => {
    await mostrar("/comunidad/demo/desafio/yerba", { ...EJEMPLOS, publicaciones: [] });
    expect(texto(capa())).toContain("Todavía no hay videos");
  });

  it("con los puntos apagados no se nombran; prendidos, si", async () => {
    await mostrar("/comunidad/demo/desafio/yerba");
    expect(texto(capa()).toLowerCase()).not.toContain("puntos");
    act(() => raiz.unmount());
    vi.mocked(estadoDePuntos).mockResolvedValue({ activo: true, nombre: { singular: "punto", plural: "puntos" }, pesos_por_punto: 1000, puntos_invitada: 1, texto_del_canje: "El canje todavía no está." });
    raiz = createRoot(contenedor);
    await mostrar("/comunidad/demo/desafio/yerba");
    expect(texto(capa())).toContain("Sumás puntos te elijan o no.");
  });
});

describe("sumar un video", () => {
  it("un link malo lo dice, deja lo escrito y enfoca el campo", async () => {
    await mostrar("/comunidad/demo/sumar/yerba");
    await publicar("https://google.com", "Mi mate");
    expect(texto($('[role="alert"]'))).toBe("Tiene que ser el link de un video de Instagram o TikTok");
    expect($<HTMLInputElement>("#com-link").value).toBe("https://google.com");
    expect($<HTMLInputElement>("#com-titulo").value).toBe("Mi mate");
    expect(document.activeElement).toBe($("#com-link"));
  });

  it("publicar lo deja primero en Para vos, y atras no vuelve al formulario", async () => {
    const router = await mostrar("/comunidad/demo?v=desafios");
    await tocar($(".naipe"));
    await tocar(boton("Sumar mi video", capa()));
    await publicar("instagram.com/reel/abc", "Mate en la plaza");
    expect(router.state.location.pathname).toBe("/comunidad/demo");
    expect(capas()).toHaveLength(0);
    expect(texto($(".pieza"))).toContain("Mate en la plazaRo, Palermo");
    expect(boton("Sumá tu video")).toBeUndefined();
    expect(texto($(".com-dicho"))).toContain("Tu video ya se ve");
    await act(async () => void router.navigate(-1));
    expect(router.state.location.pathname).toBe("/comunidad/demo/desafio/yerba");
    expect(texto(capa())).toContain("Sumaste tu video");
    await act(async () => void router.navigate(-1));
    expect($(".naipe").textContent).toContain("Participás");
  });

  it("sin titulo se llama Mi video, y el link abre afuera sin referencia", async () => {
    await mostrar("/comunidad/demo/sumar/yerba");
    await publicar("https://www.tiktok.com/@ro/video/1?x=2", "  ");
    await tocar(boton(/Mi videoRo/));
    const enlace = capa().querySelector<HTMLAnchorElement>("a.boton")!;
    expect(enlace.href).toBe("https://www.tiktok.com/@ro/video/1");
    expect(enlace.rel).toContain("noopener");
    expect(enlace.rel).toContain("noreferrer");
  });

  it("el titulo se muestra como texto", async () => {
    await mostrar("/comunidad/demo/sumar/yerba");
    await publicar("instagram.com/reel/abc", "<img src=x onerror=a()>");
    expect(texto($(".pie b"))).toBe("<img src=x onerror=a()>");
    expect(document.querySelector("img[onerror], img[src='x']")).toBeNull();
  });

  it("sin la compra, la direccion de sumar lleva al desafio", async () => {
    const router = await mostrar("/comunidad/demo/sumar/aceite");
    expect(router.state.location.pathname).toBe("/comunidad/demo/desafio/aceite");
  });
});

describe("publicacion", () => {
  it("el me gusta suma y vuelve", async () => {
    await mostrar("/comunidad/demo/video/2");
    const corazon = () => capa().querySelector<HTMLElement>(".gusta")!;
    expect(texto(corazon())).toBe("212");
    await tocar(corazon());
    expect(texto(corazon())).toBe("213");
    expect(corazon().getAttribute("aria-pressed")).toBe("true");
    await tocar(corazon());
    expect(texto(corazon())).toBe("212");
  });

  it("de un ejemplo, Ver en TikTok avisa y no sale", async () => {
    const router = await mostrar("/comunidad/demo/video/2");
    expect(capa().querySelector("a")).toBeNull();
    await tocar(boton(/^Ver en TikTok/, capa()));
    expect(texto($(".com-dicho"))).toContain("Es un ejemplo");
    expect(router.state.location.pathname).toBe("/comunidad/demo/video/2");
  });

  it("de un desafio cerrado: dice Cerrado, sin invitar", async () => {
    await mostrar("/comunidad/demo/video/6");
    expect(texto(capa())).toContain("Una cena para ocho");
    expect(texto(capa())).toContain("Cerrado");
    expect(boton(/Participar|Sumar/, capa())).toBeUndefined();
  });
});

describe("siguiendo y avisos", () => {
  it("seguir y dejar de seguir", async () => {
    await mostrar("/comunidad/demo?v=siguiendo");
    expect(texto($(".marcas"))).toContain("Café Ejemplo");
    await tocar(boton("Seguir a Yerba Ejemplo"));
    expect(texto($(".marcas"))).toContain("Yerba Ejemplo");
    await tocar(boton(/^Yerba Ejemplo/, $(".marcas")));
    await volver();
    await tocar(boton("Avisos de Yerba Ejemplo"));
    expect(boton("Avisos de Yerba Ejemplo").getAttribute("aria-pressed")).toBe("false");
  });

  it("dejar de seguir la saca de la lista", async () => {
    await mostrar("/comunidad/demo?v=siguiendo", { ...EJEMPLOS, siguiendo: ["cafe"] });
    await tocar(boton(/^Café Ejemplo/, $(".marcas")));
    await volver();
    await tocar(boton("Seguir a Yerba Ejemplo"));
    await tocar(boton(/^Yerba Ejemplo.*Un año/, $(".marcas")));
    await volver();
    await act(async () => void 0);
    await tocar(boton(/Lácteos EjemploSin desafíos/));
    await tocar(boton("Seguir a Lácteos Ejemplo", capa()));
    await tocar(boton("Siguiendo a Lácteos Ejemplo", capa()));
    await volver();
    expect(texto($(".marcas"))).not.toContain("Lácteos Ejemplo");
    expect(texto($(".marcas"))).toContain("Yerba Ejemplo");
  });

  it("lo tocado dura la visita: al recargar vuelve el ejemplo", async () => {
    await mostrar("/comunidad/demo?v=siguiendo");
    await tocar(boton("Seguir a Yerba Ejemplo"));
    const otraVez = async () => {
      act(() => raiz.unmount());
      raiz = createRoot(contenedor);
      await mostrar("/comunidad/demo?v=siguiendo");
    };
    await otraVez();
    expect(texto($(".marcas"))).toContain("Yerba Ejemplo");
    olvidarComunidad(); // lo que hace recargar: la memoria de la pagina se pierde
    await otraVez();
    expect(texto($(".marcas"))).not.toContain("Yerba Ejemplo");
  });

  it("sin seguir a ninguna, explica para que sirve", async () => {
    await mostrar("/comunidad/demo?v=siguiendo", { ...EJEMPLOS, siguiendo: [] });
    expect(texto($(".dice"))).toContain("Seguí una marca");
    expect($$(".fila")).toHaveLength(EJEMPLOS.marcas.length);
  });

  it("Nuevo se va al abrir el desafio, y la marca de la solapa tambien", async () => {
    await mostrar("/comunidad/demo?v=siguiendo");
    expect(texto($(".marcas"))).toContain("Nuevo");
    expect(texto(solapa("Siguiendo"))).toContain("Hay novedades");
    await tocar(boton(/^Café Ejemplo/, $(".marcas")));
    await volver();
    expect(texto($(".marcas"))).not.toContain("Nuevo");
    expect(texto(solapa("Siguiendo"))).not.toContain("Hay novedades");
  });

  const cargar = () => tocar(boton("Que Lácteos cargue un desafío"));

  it("la marca seguida avisa, y el aviso abre el desafio", async () => {
    const router = await mostrar("/comunidad/demo?v=siguiendo");
    await cargar();
    expect(texto($(".com-aviso"))).toContain("Lácteos Ejemplo cargó un desafío");
    expect(texto($(".com-aviso"))).not.toContain("teléfono");
    await tocar($(".com-aviso button"));
    expect(router.state.location.pathname).toBe("/comunidad/demo/desafio/leche");
    expect(texto(capa())).toContain("Desayunos por un mes");
  });

  it.each([
    ["que no sigue", { ...EJEMPLOS, siguiendo: ["cafe"] }, null],
    ["con la campanita apagada", EJEMPLOS, "Avisos de Lácteos Ejemplo"],
    ["con todos los avisos apagados", EJEMPLOS, /^Avisos(Los ves|Apagados)/],
  ])("no avisa una marca %s", async (_caso, ejemplos, apagar) => {
    await mostrar("/comunidad/demo?v=siguiendo", ejemplos as Ejemplos);
    if (apagar) await tocar(typeof apagar === "string" ? boton(apagar) : $('.llave[role="switch"]'));
    await cargar();
    expect($(".com-aviso button")).toBeNull();
    await tocar(solapa("Desafíos"));
    expect($$(".premio")[0].textContent).toBe("Desayunos por un mes");
  });
});

describe("personas y marcas", () => {
  it("sin permiso no hay bloque de compras", async () => {
    await mostrar("/comunidad/demo/persona/3");
    expect(texto(capa())).not.toContain("Lo que más compra");
  });

  it("el perfil propio viene con el permiso apagado", async () => {
    await mostrar("/comunidad/demo/persona/99");
    const llave = capa().querySelector<HTMLElement>('[role="switch"]')!;
    expect(llave.getAttribute("aria-checked")).toBe("false");
    expect(texto(llave)).toContain("No se lo mostrás a nadie");
    await tocar(llave);
    expect(texto(llave)).toContain("Lo ven las marcas");
  });

  it("con los puntos apagados el perfil no los nombra", async () => {
    await mostrar("/comunidad/demo/persona/1");
    expect(texto(capa())).not.toContain("puntos");
  });

  it("una marca sin desafio: ofertas y seguir, sin bloque vacio", async () => {
    await mostrar("/comunidad/demo/marca/galletitas");
    expect(texto(capa())).toContain("En oferta hoy");
    expect(texto(capa())).not.toContain("Su desafío");
    expect(boton("Seguir a Galletitas Ejemplo")).toBeTruthy();
  });
});

describe("abrir y volver", () => {
  it("con la pantalla abierta lo de abajo no se toca, y al volver el foco queda en lo tocado", async () => {
    await mostrar();
    const pieza = boton(/Mate en la sierra/);
    await tocar(pieza);
    expect(principal().hasAttribute("inert")).toBe(true);
    await volver();
    expect(capas()).toHaveLength(0);
    expect(principal().hasAttribute("inert")).toBe(false);
    expect(document.activeElement).toBe(pieza);
  });

  it("enlace directo: Volver lleva a Desafios", async () => {
    const router = await mostrar("/comunidad/demo/desafio/yerba");
    await volver();
    expect(router.state.location.pathname + router.state.location.search).toBe("/comunidad/demo?v=desafios");
    expect(capas()).toHaveLength(0);
  });

  it("tres pantallas seguidas y tres vueltas", async () => {
    const router = await mostrar();
    await tocar(boton(/Mate en la sierra/));
    await tocar(capa().querySelector<HTMLElement>(".vidrio")!);
    await tocar(boton(/Yerba por seis meses/, capa()));
    expect(capas().map((c) => c.getAttribute("aria-label"))).toEqual(["Mate en la sierra", "Juli", "Yerba Ejemplo"]);
    await volver();
    expect(capa().getAttribute("aria-label")).toBe("Juli");
    await volver();
    await volver();
    expect(router.state.location.pathname).toBe("/comunidad/demo");
    expect(capas()).toHaveLength(0);
  });

  it.each(["/comunidad/demo/desafio/nada", "/comunidad/demo/nada", "/comunidad/demo/persona/500", "/comunidad/demo/desafio/leche"])("%s lleva a Comunidad", async (ruta) => {
    const router = await mostrar(ruta);
    expect(router.state.location.pathname).toBe("/comunidad/demo");
    expect(capas()).toHaveLength(0);
  });

  /* Animaciones de mentira: terminan cuando el test quiere. */
  function animaciones() {
    const hechas: { playState: string; playbackRate: number; reverse: () => void; cancel: () => void; finished: Promise<void>; terminar: () => void }[] = [];
    Element.prototype.animate = function () {
      let terminar = () => {};
      const a = {
        playState: "running",
        playbackRate: 1,
        finished: new Promise<void>((ok) => (terminar = ok)),
        reverse: vi.fn(function (this: void) {
          a.playbackRate = -1;
        }),
        cancel: () => {},
        terminar: () => {
          a.playState = "finished";
          terminar();
        },
      };
      hechas.push(a);
      return a as unknown as Animation;
    };
    return hechas;
  }

  it("Volver a mitad de camino invierte desde donde esta", async () => {
    const hechas = animaciones();
    await mostrar("/comunidad/demo?v=desafios");
    await tocar($(".naipe"));
    const deAbrir = hechas.filter((a) => a.playState === "running");
    await volver();
    const invertidas = deAbrir.filter((a) => a.playbackRate === -1);
    expect(invertidas.length).toBeGreaterThan(0);
    expect(capas()).toHaveLength(1);
    await act(async () => hechas.forEach((a) => a.terminar()));
    expect(capas()).toHaveLength(0);
  });

  it("con Reducir movimiento no se anima nada", async () => {
    const hechas = animaciones();
    reducido = true;
    await mostrar("/comunidad/demo?v=desafios");
    await tocar($(".naipe"));
    expect(texto(capa())).toContain("En qué consiste");
    await volver();
    expect(capas()).toHaveLength(0);
    expect(hechas).toHaveLength(0);
  });
});
