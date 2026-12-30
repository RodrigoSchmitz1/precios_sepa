// @vitest-environment jsdom
import { devolverSacados, sacarTachados, tacharEnLista } from "./lista";
import { describe, expect, it } from "vitest";
import type { ItemLista } from "../types";
import { agregarALista, cambiarEnLista, leerLista, listaALink, listaDelLink, MAXIMO_PRODUCTOS, MAXIMO_UNIDADES, sumarListas, textoPedido } from "./lista";

const item = (id: string, cantidad = 1): ItemLista => ({ id_producto: id, nombre: `Producto ${id}`, cantidad });

describe("agregarALista", () => {
  it("agrega al final", () => {
    expect(agregarALista([item("a")], item("b")).map((i) => i.id_producto)).toEqual(["a", "b"]);
  });

  it("no repite un producto y devuelve la misma lista", () => {
    const lista = [item("a")];
    expect(agregarALista(lista, item("a", 3))).toBe(lista);
  });

  it(`no pasa de ${MAXIMO_PRODUCTOS} productos`, () => {
    const llena = Array.from({ length: MAXIMO_PRODUCTOS }, (_, i) => item(String(i)));
    expect(agregarALista(llena, item("otro"))).toBe(llena);
  });

  it("acota la cantidad entre 1 y el máximo", () => {
    expect(agregarALista([], item("a", 0))[0].cantidad).toBe(1);
    expect(agregarALista([], item("a", 500))[0].cantidad).toBe(MAXIMO_UNIDADES);
  });
});

describe("la lista en un link (openspec compartir-y-pegar-la-lista)", () => {
  it("ida y vuelta, sin escribir la cantidad 1", () => {
    const link = listaALink([item("7790387000014", 2), item("7790742192301")]);
    expect(link).toBe("7790387000014x2-7790742192301");
    expect(listaDelLink(link)).toEqual([
      { id_producto: "7790387000014", cantidad: 2 },
      { id_producto: "7790742192301", cantidad: 1 },
    ]);
  });

  it("descarta códigos inválidos y repetidos, y acota cantidades y productos", () => {
    expect(listaDelLink("<script>-12-7790387000014x0-7790387000014x5-abc")).toEqual([{ id_producto: "7790387000014", cantidad: 1 }]);
    expect(listaDelLink("7790387000014x99")).toEqual([{ id_producto: "7790387000014", cantidad: 99 }]);
    const muchos = Array.from({ length: 80 }, (_, i) => String(7790000000000 + i)).join("-");
    expect(listaDelLink(muchos)).toHaveLength(MAXIMO_PRODUCTOS);
    expect(listaDelLink(null)).toEqual([]);
  });

  it("sumar: los nuevos al final y en un repetido la cantidad mayor", () => {
    const r = sumarListas([item("1", 1), item("2", 5)], [item("2", 3), item("3", 2), item("1", 4)]);
    expect(r.map((i) => [i.id_producto, i.cantidad])).toEqual([
      ["1", 4],
      ["2", 5],
      ["3", 2],
    ]);
  });

  it("sumar respeta el tope de productos", () => {
    const llena = Array.from({ length: MAXIMO_PRODUCTOS }, (_, i) => item(String(i)));
    expect(sumarListas(llena, [item("nuevo")])).toHaveLength(MAXIMO_PRODUCTOS);
  });
});

describe("lo pedido y cambiar un producto (openspec dictar-la-lista)", () => {
  const leche: ItemLista = { id_producto: "1", nombre: "Leche", cantidad: 2, categoria: "Leche", pedido: "Leche" };
  const fideos: ItemLista = { id_producto: "2", nombre: "Lucchetti 500 g", cantidad: 3, categoria: "Fideos", pedido: "Fideos" };
  const baratos: ItemLista = { id_producto: "3", nombre: "Día 500 g", cantidad: 1, categoria: "Fideos" };

  it("cambia en el mismo lugar con la cantidad y lo pedido del anterior", () => {
    expect(cambiarEnLista([fideos, leche], "2", baratos)).toEqual([
      { id_producto: "3", nombre: "Día 500 g", cantidad: 3, categoria: "Fideos", pedido: "Fideos" },
      leche,
    ]);
  });

  it("si el nuevo ya estaba, quedan juntos con la cantidad mayor", () => {
    const r = cambiarEnLista([fideos, leche, { ...baratos, cantidad: 5 }], "2", baratos);
    expect(r.map((i) => [i.id_producto, i.cantidad])).toEqual([["3", 5], ["1", 2]]);
  });

  it("si el nuevo trae lo pedido corregido, vale ese", () => {
    expect(cambiarEnLista([fideos], "2", { ...baratos, pedido: "Sprite" })[0].pedido).toBe("Sprite");
  });

  it("un id que no está no cambia nada", () => {
    const lista = [leche];
    expect(cambiarEnLista(lista, "99", baratos)).toBe(lista);
  });

  it("sumar conserva lo pedido si el que estaba no lo tenía", () => {
    const sinPedido = { ...leche, pedido: undefined };
    expect(sumarListas([sinPedido], [leche])[0].pedido).toBe("Leche");
  });

  it("una lista vieja sin pedido se lee igual y un pedido raro se descarta", () => {
    window.localStorage.setItem(
      "changuito.lista.v1",
      JSON.stringify([
        { id_producto: "1", nombre: "Leche", cantidad: 1 },
        { id_producto: "2", nombre: "Fideos", cantidad: 1, pedido: { malo: true } },
        { id_producto: "3", nombre: "Yerba", cantidad: 1, pedido: "x".repeat(200) },
      ])
    );
    expect(leerLista().map((i) => "pedido" in i)).toEqual([false, false, false]);
    window.localStorage.removeItem("changuito.lista.v1");
  });

  it("lo pedido va con mayúscula inicial", () => {
    expect(textoPedido("  fideos   tirabuzón ")).toBe("Fideos tirabuzón");
  });
});

describe("tachar (lista-compartida-en-vivo)", () => {
  const dos = [
    { id_producto: "7790001", nombre: "Leche", cantidad: 1 },
    { id_producto: "7790002", nombre: "Pan", cantidad: 2 },
  ];
  it("va y vuelve, y no viaja en el link ni al sumar", () => {
    const tachada = tacharEnLista(dos, "7790001");
    expect(tachada[0].tachado).toBe(true);
    expect(tacharEnLista(tachada, "7790001")).toEqual(dos);
    expect(listaALink(tachada)).toBe(listaALink(dos));
    expect(sumarListas([], tachada)).toEqual(dos);
    expect(sacarTachados(tachada)).toEqual([dos[1]]);
    expect(devolverSacados(tachada, [dos[1]], (i) => !!i.tachado)).toEqual(tachada);
    expect(devolverSacados(tachada, [], () => true)).toEqual(tachada);
  });
  it("una lista vieja se abre sin tachados y un valor raro se descarta", () => {
    window.localStorage.setItem("changuito.lista.v1", JSON.stringify([dos[0], { ...dos[1], tachado: "si" }]));
    expect(leerLista()).toEqual(dos);
  });
});
