import { describe, expect, it, vi } from "vitest";
import { compartir, textoDelResultado, textoEnUnaLinea, textoParaCompartir, type DatosDelResultado } from "./compartir";

const DATOS = {
  titulo: "Yerba · Changuito",
  texto: "En Palermo conviene en Día",
  url: "https://x.test/mismo-producto?p=1&zona=AR-C%3APalermo",
};

function navegador(share?: () => Promise<void>, escribir: () => Promise<void> = () => Promise.resolve()) {
  return { share, clipboard: { writeText: vi.fn(escribir) } } as unknown as Navigator;
}

describe("compartir", () => {
  it("usa el menú nativo con el titular y el link", async () => {
    const share = vi.fn(() => Promise.resolve());
    const nav = navegador(share);
    expect(await compartir(DATOS, nav)).toBe("compartido");
    expect(share).toHaveBeenCalledWith({ title: DATOS.titulo, text: DATOS.texto, url: DATOS.url });
    expect(nav.clipboard.writeText).not.toHaveBeenCalled();
  });

  it("cerrar el menú no es un error ni copia nada", async () => {
    const nav = navegador(() => Promise.reject(new DOMException("cancelado", "AbortError")));
    expect(await compartir(DATOS, nav)).toBe("cancelado");
    expect(nav.clipboard.writeText).not.toHaveBeenCalled();
  });

  it("sin menú nativo copia el link", async () => {
    const nav = navegador(undefined);
    expect(await compartir(DATOS, nav)).toBe("copiado");
    expect(nav.clipboard.writeText).toHaveBeenCalledWith(DATOS.url);
  });

  it("si el menú falla por otra razón, copia", async () => {
    const nav = navegador(() => Promise.reject(new DOMException("no", "NotAllowedError")));
    expect(await compartir(DATOS, nav)).toBe("copiado");
  });

  it("si tampoco se puede copiar, avisa la falla", async () => {
    const nav = navegador(undefined, () => Promise.reject(new Error("sin permiso")));
    expect(await compartir(DATOS, nav)).toBe("fallo");
  });
});

describe("textoEnUnaLinea", () => {
  it("junta los espacios y saltos", () => {
    expect(textoEnUnaLinea("  En Palermo\n  conviene   en Día ")).toBe("En Palermo conviene en Día");
    expect(textoEnUnaLinea(null)).toBe("");
  });
});

describe("textoParaCompartir", () => {
  it("el producto y el titular, con la zona de quien comparte", () => {
    expect(textoParaCompartir("Yerba Playadito 500 g", "En tu zona cuesta casi lo mismo: de $ 2.789 en Disco", "Palermo, CABA")).toBe(
      "Yerba Playadito 500 g: En Palermo, CABA cuesta casi lo mismo: de $ 2.789 en Disco",
    );
    expect(textoParaCompartir("Yerba", "Conviene en Día: $ 2.490, 9% menos que en tu zona", "Palermo, CABA")).toBe(
      "Yerba: Conviene en Día: $ 2.490, 9% menos que en Palermo, CABA",
    );
  });

  it("sin zona, el titular tal cual; sin titular, el nombre", () => {
    expect(textoParaCompartir("Yerba", "Más barata en Vea", null)).toBe("Yerba: Más barata en Vea");
    expect(textoParaCompartir("Yerba", "  ", "Palermo, CABA")).toBe("Yerba");
  });
});

describe("compartir la lista (openspec compartir-y-pegar-la-lista)", () => {
  it("sin menú nativo copia el texto y el link juntos", async () => {
    const nav = navegador(undefined);
    expect(await compartir(DATOS, nav, { copiarTexto: true })).toBe("copiado");
    expect(nav.clipboard.writeText).toHaveBeenCalledWith(`${DATOS.texto}\n${DATOS.url}`);
  });

});

/* El resultado para compartir (openspec resultado-para-compartir). */
describe("textoDelResultado", () => {
  const pesos = (v: number) => `$ ${v.toLocaleString("es-AR")}`;
  const items = (n: number) => Array.from({ length: n }, (_, i) => ({ nombre: `Producto ${i + 1}`, cantidad: 1 }));
  const base = (cambios: Partial<DatosDelResultado> = {}): DatosDelResultado => ({
    items: items(12),
    zona: "Lomas de Zamora, Buenos Aires",
    completas: [
      { cadena: "Coto", total: 49100 },
      { cadena: "Vea", total: 51000 },
      { cadena: "Carrefour", total: 45300 },
      { cadena: "Día", total: 47900 },
    ],
    comparados: 12,
    fecha: "2026-12-06",
    hoy: "2026-12-07",
    formatearPesos: pesos,
    ...cambios,
  });

  it("tres cadenas de cuatro, de la más barata a la más cara, con la fecha del dato", () => {
    const lineas = textoDelResultado(base()).split("\n");
    expect(lineas.slice(0, 6)).toEqual([
      "🛒 Mi compra de 12 productos en Lomas de Zamora, Buenos Aires:",
      "• Carrefour $ 45.300 (la más barata)",
      "• Día $ 47.900 (+$ 2.600)",
      "• Coto $ 49.100 (+$ 3.800)",
      "Precios oficiales (SEPA) del domingo 6 de diciembre.",
      "",
    ]);
    expect(lineas.join("\n")).not.toContain("Vea");
    expect(lineas.at(-1)).toBe("Mirá la lista y compará en tu zona:");
  });

  it("precios de hoy", () => {
    expect(textoDelResultado(base({ fecha: "2026-12-07" }))).toContain("Precios oficiales (SEPA) de hoy.");
  });

  it("sin fecha, o mal formada, la línea queda sin fecha", () => {
    expect(textoDelResultado(base({ fecha: null }))).toContain("Precios oficiales (SEPA).");
    expect(textoDelResultado(base({ fecha: "06/12" }))).toContain("Precios oficiales (SEPA).");
  });

  it("si faltan productos en la zona, dice cuántos se compararon", () => {
    expect(textoDelResultado(base({ comparados: 10 }))).toContain("comparando 10 de los 12 productos");
  });

  it("una sola cadena con todo: la única, sin ahorro", () => {
    const texto = textoDelResultado(base({ completas: [{ cadena: "Carrefour", total: 45300 }] }));
    expect(texto).toContain("Solo Carrefour tiene todo cerca: $ 45.300");
    expect(texto).not.toContain("más barata");
    expect(texto).not.toContain("+$");
  });

  it("sin zona no nombra cadenas ni precios", () => {
    const texto = textoDelResultado(base({ zona: null, items: items(2) }));
    expect(texto).toBe("Mi lista del súper · 2 productos\n• 1 × Producto 1\n• 1 × Producto 2\nArmala y comparala en tu zona:");
  });

  it("sin cadena con todo, tampoco", () => {
    const texto = textoDelResultado(base({ completas: [], items: [{ nombre: "Yerba", cantidad: 2 }] }));
    expect(texto).toBe("Mi lista del súper · 1 producto\n• 2 × Yerba\nArmala y comparala en tu zona:");
  });

  it("una lista larga muestra 10 productos y cuántos más", () => {
    const lineas = textoDelResultado(base({ items: items(14) })).split("\n");
    expect(lineas).toContain("• 1 × Producto 10");
    expect(lineas).not.toContain("• 1 × Producto 11");
    expect(lineas).toContain("y 4 más");
  });
});
