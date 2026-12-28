import { describe, expect, it } from "vitest";
import type { Gasto, LineaGasto, PrecioEnCadena, ProductoDetalle, PromoCerca } from "../types";
import { agruparPorPrecio, detalleDeProducto, fraseParaCompartir, textoDistancia, ultimaCompra } from "./detalleDeProducto";

const HOY = "2026-12-23";

export function precio(cadena: string, precio_mediano: number, extra: Partial<PrecioEnCadena> = {}): PrecioEnCadena {
  return {
    cadena,
    precio_mediano,
    precio_minimo: precio_mediano,
    precio_maximo: precio_mediano,
    sucursales: 80,
    precio_creible: true,
    fecha_precio: HOY,
    cambio: null,
    ...extra,
  };
}

function producto(precios: PrecioEnCadena[], extra: Partial<ProductoDetalle> = {}): ProductoDetalle {
  const creibles = precios.filter((x) => x.precio_creible).map((x) => x.precio_mediano);
  const bajo = Math.min(...creibles);
  const alto = Math.max(...creibles);
  return {
    id_producto: "7790000000001",
    descripcion: "PRODUCTO",
    marca: null,
    categoria: null,
    cadenas: precios.length,
    empresas: precios.length,
    precio_mas_bajo: bajo,
    precio_mas_alto: alto,
    diferencia_pct: Math.round(((alto - bajo) / bajo) * 1000) / 10,
    cantidad_normalizada: 500,
    unidad_normalizada: "g",
    cadenas_descartadas: precios.length - creibles.length,
    extremos_respaldados: true,
    fecha_datos: HOY,
    precios,
    ...extra,
  };
}

export function promo(cadena: string, precio_promo: number, extra: Partial<PromoCerca> = {}): PromoCerca {
  return {
    cadena,
    nombre_sucursal: "Sucursal",
    calle: "Bartolomé Mitre",
    numero: "3977",
    barrio: "Almagro",
    localidad: null,
    latitud: 0,
    longitud: 0,
    id_producto: "7790000000001",
    descripcion: "PRODUCTO",
    distancia_km: 0.1,
    otras_sucursales_cerca: 0,
    precio_lista: 4175,
    precio_promo,
    descuento_pct: 35,
    leyenda: null,
    nivel_evidencia: "leyenda",
    vigente_hasta: "2026-12-30",
    requiere_compra_multiple: false,
    ...extra,
  } as PromoCerca;
}

const PRECIOS = [precio("Vea", 1790), precio("Día", 2310), precio("Disco", 2350), precio("Unicoop", 1676)];
const ZONA = new Set(["Vea", "Día", "Disco"]);
const nbsp = (s: string) => s.replace(/[\u00a0\u202f]/g, " ");
const armar = (precios: PrecioEnCadena[], cadenasZona: Set<string> | null, promos: PromoCerca[] = [], extra?: Partial<ProductoDetalle>) =>
  detalleDeProducto(producto(precios, extra), { cadenasZona, promos });

describe("el precio de arriba y las filas", () => {
  it("diferencia en la zona: la más barata va destacada y cada fila dice su precio menos el de arriba", () => {
    const d = armar(PRECIOS, ZONA);
    expect(d.caso).toBe("diferencia");
    expect(d.arriba.precio).toBe(1790);
    expect(d.arriba.cadenas).toEqual(["Vea"]);
    expect(nbsp(d.titulo)).toBe("En Disco pagás $ 560 más");
    expect(d.filas.map((f) => [f.nombre, f.masCaro, f.gana])).toEqual([
      ["Vea", null, true],
      ["Día", 520, false],
      ["Disco", 560, false],
    ]);
    for (const f of d.filas) if (f.masCaro !== null) expect(f.masCaro).toBe(f.precio - d.arriba.precio);
    expect(d.filas[2].barra).toBeGreaterThan(d.filas[1].barra);
    expect(d.resto.map((f) => f.nombre)).toEqual(["Unicoop"]);
  });

  it("un 2% más se dibuja como un 2%, no como la barra entera", () => {
    const d = armar([precio("Vea", 2190), precio("Día", 2225)], new Set(["Vea", "Día"]));
    expect(d.filas[1].barra).toBeLessThan(0.1);
    expect(d.filas[1].masCaro).toBe(35);
  });

  it("casi lo mismo: lo dice con la diferencia y no destaca ninguna fila", () => {
    const d = armar([precio("Vea", 5079), precio("Día", 5250)], new Set(["Vea", "Día"]));
    expect(d.caso).toBe("casi_igual");
    expect(nbsp(d.titulo)).toBe("Sale casi lo mismo en todos: $ 171 de diferencia");
    expect(d.filas.some((f) => f.gana)).toBe(false);
  });

  it("el mismo precio en todas: una sola fila, sin barra", () => {
    const d = armar([precio("Vea", 2200), precio("Día", 2200)], new Set(["Vea", "Día"]));
    expect(d.caso).toBe("igual");
    expect(d.titulo).toBe("Sale lo mismo en todas");
    expect(d.filas).toHaveLength(1);
    expect(d.filas[0].barra).toBe(0);
  });

  it("una sola cadena cerca", () => {
    const d = armar(PRECIOS, new Set(["Vea"]));
    expect(d.caso).toBe("una_cadena");
    expect(d.filas).toHaveLength(1);
    expect(d.filas[0].masCaro).toBeNull();
    expect(d.filas[0].gana).toBe(false);
  });

  it("ninguna cadena cerca: el precio del país y la lista entera en el resto", () => {
    const d = armar(PRECIOS, new Set(["Coto"]));
    expect(d.caso).toBe("no_en_zona");
    expect(d.arriba).toMatchObject({ precio: 1676, cadenas: ["Unicoop"], delPais: true });
    expect(d.filas).toEqual([]);
    expect(d.resto).toHaveLength(4);
  });

  it("precio dudoso en la zona: no es el grande", () => {
    const d = armar([precio("Vea", 500, { precio_creible: false }), precio("Unicoop", 4983)], new Set(["Vea"]));
    expect(d.caso).toBe("sin_creible_en_zona");
    expect(d.arriba).toMatchObject({ precio: 4983, delPais: true });
    expect(d.filas[0]).toMatchObject({ masCaro: null, gana: false });
    expect(d.filas[0].notas.join()).toContain("mal cargado");
  });

  it("sin zona: las 6 más baratas y el resto plegado", () => {
    const d = armar(Array.from({ length: 13 }, (_, i) => precio(`C${i}`, 1000 + i * 100)), null);
    expect(d.alcance).toBe("pais");
    expect(d.filas).toHaveLength(6);
    expect(d.resto).toHaveLength(7);
    expect(nbsp(d.titulo)).toBe("En C12 pagás $ 1.200 más");
  });

  it("sin zona y con extremos sin respaldo no anuncia la diferencia", () => {
    const d = armar([precio("Vea", 1000, { sucursales: 1 }), precio("Día", 2000)], null, [], { extremos_respaldados: false });
    expect(d.caso).toBe("sin_respaldo");
    expect(d.titulo).toBe("Cuánto sale en cada súper");
    expect(d.filas[0].gana).toBe(false);
    expect(d.filas[0].notas).toContain("1 sucursal en el país");
  });

  it("un precio fuera de la comparación va al final, sin barra", () => {
    const d = armar([precio("Vea", 309, { precio_creible: false }), precio("Día", 2000), precio("Disco", 2500)], new Set(["Vea", "Día", "Disco"]));
    expect(d.filas.map((f) => f.nombre)).toEqual(["Día", "Disco", "Vea"]);
    expect(d.filas[2]).toMatchObject({ barra: 0, masCaro: null });
  });
});

describe("la oferta cerca", () => {
  const precios = [precio("Día", 4175), precio("Vea", 4190), precio("Disco", 4500)];
  const zona = new Set(["Día", "Vea", "Disco"]);

  it("la que gana es el precio grande y su cadena aparece una sola vez", () => {
    const d = armar(precios, zona, [promo("Día", 2715)]);
    expect(d.arriba.precio).toBe(2715);
    expect(d.arriba.promo?.cadena).toBe("Día");
    expect(d.filas.map((f) => f.nombre)).toEqual(["Día", "Vea", "Disco"]);
    expect(d.filas[0]).toMatchObject({ gana: true, precio: 2715 });
    expect(d.filas[0].notas[0]).toContain("Con la oferta en Bartolomé Mitre 3977");
    expect(d.filas[2].masCaro).toBe(4500 - 2715);
    expect(d.titulo).toBe("Cuánto más pagás en otro súper");
    // Los mayoristas se siguen comparando contra el precio de lista.
    expect(d.precioSuper).toBe(4175);
  });

  it("de compra múltiple o de mayorista nunca es el precio grande", () => {
    const d = armar(precios, zona, [promo("Vea", 2000, { requiere_compra_multiple: true }), promo("Makro", 1500, { mayorista: true })]);
    expect(d.arriba).toMatchObject({ precio: 4175, promo: null });
    expect(d.otrasOfertas.map((o) => o.cadena)).toEqual(["Makro", "Vea"]);
  });

  it("hasta 3 en total, de la más barata a la más cara", () => {
    const d = armar(precios, zona, [promo("A", 3000), promo("B", 2000), promo("C", 2500), promo("D", 3500)]);
    expect(d.arriba.promo?.cadena).toBe("B");
    expect(d.otrasOfertas.map((o) => o.cadena)).toEqual(["C", "A"]);
  });

  it("una que no baja del precio de la zona no se muestra", () => {
    const d = armar(precios, zona, [promo("Vea", 4180)]);
    expect(d.arriba.promo).toBeNull();
    expect(d.otrasOfertas).toEqual([]);
  });

  it("sin zona no hay ofertas", () => {
    expect(armar(precios, null, [promo("Día", 2715)])).toMatchObject({ arriba: { promo: null }, otrasOfertas: [] });
  });
});

describe("agrupar por precio igual", () => {
  it("junta empresas distintas", () => {
    const d = armar([precio("Vea", 4190), precio("Disco", 4500), precio("Jumbo", 4500)], null);
    expect(d.filas.map((f) => f.nombre)).toEqual(["Vea", "Disco y Jumbo"]);
  });

  it("no junta fechas distintas, no creíble, farmacia ni tienda online", () => {
    const grupos = agruparPorPrecio(
      [
        precio("A", 100),
        precio("B", 100, { fecha_precio: "2026-11-10" }),
        precio("C", 100, { precio_creible: false }),
        precio("D", 100, { farmacia: true }),
        precio("Monarca", 100),
      ],
      new Set(["Monarca"]),
    );
    expect(grupos).toHaveLength(5);
  });

  it("el cambio de precio va sin nombres solo si es el mismo en todas", () => {
    const suba = { precio_anterior: 2200, fecha: "2026-12-18", pct: 7 };
    const uno = armar([precio("Disco", 2350, { cambio: suba }), precio("Jumbo", 2350)], null);
    expect(uno.filas[0].cambios).toEqual([{ texto: "Disco subió 7% el 18/12", sube: true }]);
    const todas = armar([precio("Disco", 2350, { cambio: suba }), precio("Jumbo", 2350, { cambio: { ...suba, pct: 6.9 } })], null);
    expect(todas.filas[0].cambios).toEqual([{ texto: "Subió 7% el 18/12", sube: true }]);
    const distintos = armar(
      [precio("Disco", 2350, { cambio: suba }), precio("Jumbo", 2350, { cambio: { ...suba, pct: -3 } })],
      null,
    );
    expect(distintos.filas[0].cambios.map((c) => c.texto)).toEqual(["Disco subió 7% el 18/12", "Jumbo bajó 3% el 18/12"]);
  });
});

describe("la frase para compartir", () => {
  const frase = (d: ReturnType<typeof armar>, zona: string | null) => nbsp(fraseParaCompartir("Yerba", d, zona));

  it("con zona", () => {
    const d = armar([precio("Día", 4775), precio("Vea", 6000)], new Set(["Día", "Vea"]));
    expect(frase(d, "Palermo, CABA")).toBe("Yerba: $ 4.775 en Día, el más bajo cerca de Palermo, CABA");
  });
  it("sin zona", () => {
    expect(frase(armar(PRECIOS, null), null)).toBe("Yerba: $ 1.676 en Unicoop, el más bajo del país");
  });
  it("con oferta", () => {
    const d = armar([precio("Día", 4175)], new Set(["Día"]), [promo("Día", 2715)]);
    expect(frase(d, "Almagro, CABA")).toBe("Yerba: oferta de $ 2.715 en Día (Bartolomé Mitre 3977 · Almagro), hasta el 30/12");
  });
  it("casi lo mismo y una sola cadena", () => {
    const casi = armar([precio("Vea", 5079), precio("Día", 5250)], new Set(["Vea", "Día"]));
    expect(frase(casi, "Palermo, CABA")).toContain("casi lo mismo en los demás, cerca de Palermo, CABA");
    const una = armar(PRECIOS, new Set(["Vea"]));
    expect(frase(una, "Rafaela, Santa Fe")).toContain("la única cadena que informa su precio cerca de Rafaela");
  });
});

describe("la distancia", () => {
  it("en metros o en kilómetros", () => {
    expect(textoDistancia(0.08)).toBe("a 100 m");
    expect(textoDistancia(0.02)).toBe("a 100 m");
    expect(textoDistancia(1.24)).toBe("a 1,2 km");
  });
});

describe("la última vez", () => {
  const linea = (cantidad: number, importe: number, id_producto: string | null = "1"): LineaGasto => ({
    descripcion: "X",
    cantidad,
    precio_unitario: importe / cantidad,
    importe,
    codigo: null,
    id_producto,
    nombre: null,
    categoria: "Yerba",
    vinculo: id_producto ? "codigo" : "ninguno",
  });
  const gasto = (fecha: string, lineas: LineaGasto[], extra: Partial<Gasto> = {}): Gasto => ({
    id: fecha,
    origen: "foto",
    cadena: "Disco",
    cadenas_sepa: [],
    sucursal: null,
    fecha,
    comprobante: null,
    total: 0,
    lineas,
    descuentos: [],
    creado: 1,
    ...extra,
  });
  const ver = (gastos: Gasto[], hoy = 2715) => ultimaCompra(gastos, "1", HOY, hoy);

  it("la compra más reciente, por unidad, y cuánto menos sale hoy", () => {
    const d = ver([gasto("2026-11-01", [linea(1, 3000)]), gasto("2026-12-05", [linea(2, 9000)])]);
    expect(d).toEqual({ precio: 4500, cadena: "Disco", fecha: "2026-12-05", conDescuentos: false, menos: 1785 });
  });
  it("si hoy sale más, no dice nada de la suba", () => {
    expect(ver([gasto("2026-12-05", [linea(1, 2000)])], 2300)?.menos).toBeNull();
  });
  it("de hace más de 90 días no cuenta", () => {
    expect(ver([gasto("2026-09-24", [linea(1, 4000)])])).not.toBeNull();
    expect(ver([gasto("2026-09-23", [linea(1, 4000)])])).toBeNull();
  });
  it("por peso, sin vincular, estimada, a mano y de ejemplo no cuentan", () => {
    expect(ver([gasto("2026-12-05", [linea(0.452, 1800)])])).toBeNull();
    expect(ver([gasto("2026-12-05", [linea(1, 4000, null)])])).toBeNull();
    expect(ver([gasto("2026-12-05", [linea(1, 4000)], { origen: "online", estimado: true })])).toBeNull();
    expect(ver([gasto("2026-12-05", [linea(1, 4000)], { origen: "mano" })])).toBeNull();
    expect(ver([gasto("2026-12-05", [linea(1, 4000)], { id: "ejemplo-1" })])).toBeNull();
    expect(ver([gasto("2026-12-05", [linea(1, 4000)], { origen: "online" })])).not.toBeNull();
  });
  it("con descuentos al pie lo avisa", () => {
    const d = ver([gasto("2026-12-05", [linea(1, 4000)], { descuentos: [{ descripcion: "Promo", importe: 100 }] })]);
    expect(d?.conDescuentos).toBe(true);
  });
  it("menos de la mitad o más del doble de hoy no se muestra", () => {
    expect(ver([gasto("2026-12-05", [linea(1, 450)])], 4500)).toBeNull();
    expect(ver([gasto("2026-12-05", [linea(1, 9001)])], 4500)).toBeNull();
  });
});

describe("los avisos de una fila", () => {
  it("un precio arrastrado de otro día lo dice, y el de hoy no", () => {
    const d = armar([precio("Vea", 1000, { fecha_precio: "2026-12-19" }), precio("Día", 2000)], null);
    expect(nbsp(d.filas[0].notas.join(" "))).toContain("19/12");
    expect(d.filas[1].notas).toEqual([]);
  });

  it("con menos de 3 sucursales dice cuántas son", () => {
    const d = armar([precio("Vea", 1000, { sucursales: 1 }), precio("Día", 2000, { sucursales: 2 })], null);
    expect(d.filas.map((f) => f.notas)).toEqual([["1 sucursal en el país"], ["2 sucursales en el país"]]);
  });
});
