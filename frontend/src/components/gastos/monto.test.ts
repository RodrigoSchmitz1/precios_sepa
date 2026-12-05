import { describe, expect, it } from "vitest";
import { leerMonto, montoParaEscribir, ponerPuntos, posicionTrasPuntos, sinPuntoBorrado } from "./monto";

/* Los puntos de miles aparecen mientras se escribe el monto (pedido de Rodrigo del 05-12). */
describe("ponerPuntos", () => {
  it("agrupa de a tres mientras se escribe", () => {
    expect(["1", "12", "123", "1234", "12000", "120000", "1200000", "12000000"].map(ponerPuntos)).toEqual([
      "1", "12", "123", "1.234", "12.000", "120.000", "1.200.000", "12.000.000",
    ]);
  });

  it("al sumar o borrar un dígito vuelve a agrupar", () => {
    expect(ponerPuntos("1.2345")).toBe("12.345");
    expect(ponerPuntos("12.34")).toBe("1.234");
    expect(ponerPuntos("1.23")).toBe("123");
  });

  it("la coma es el decimal, con dos dígitos como mucho", () => {
    expect(ponerPuntos("1234,")).toBe("1.234,");
    expect(ponerPuntos("1234,5")).toBe("1.234,5");
    expect(ponerPuntos("1234,567")).toBe("1.234,56");
    expect(ponerPuntos(",5")).toBe("0,5");
  });

  it("un punto recién tecleado al final es la coma decimal (teclados con punto)", () => {
    expect(ponerPuntos("1.234.")).toBe("1.234,");
    expect(ponerPuntos("1234.56")).toBe("1.234,56");
  });

  it("saca lo que no es un número y los ceros de adelante", () => {
    expect(ponerPuntos("$ 25000")).toBe("25.000");
    expect(ponerPuntos("abc")).toBe("");
    expect(ponerPuntos("")).toBe("");
    expect(ponerPuntos("007")).toBe("7");
  });

  it("lo que escribe se lee igual que antes", () => {
    for (const texto of ["12000000", "1234,5", "450.000", "43900,50"]) expect(leerMonto(ponerPuntos(texto))).toBe(leerMonto(texto));
  });
});

describe("montoParaEscribir", () => {
  it("un número guardado, con puntos y coma, que leerMonto lee igual", () => {
    expect(montoParaEscribir(450000)).toBe("450.000");
    expect(montoParaEscribir(1234.5)).toBe("1.234,5");
    expect(montoParaEscribir(2.125)).toBe("2,13");
    expect(leerMonto(montoParaEscribir(12345.67))).toBe(12345.67);
  });
});

describe("posicionTrasPuntos", () => {
  it("deja el cursor detrás de los mismos dígitos", () => {
    // "1234|" -> "1.234|"
    expect(posicionTrasPuntos("1234", 4, "1.234")).toBe(5);
    // Tecleando un 9 en el medio: "1.29|34" -> "12.9|34"
    expect(posicionTrasPuntos("1.2934", 4, "12.934")).toBe(4);
    expect(posicionTrasPuntos("1234", 0, "1.234")).toBe(0);
    // La coma sola: ",|" -> "0,|"
    expect(posicionTrasPuntos(",", 1, "0,")).toBe(2);
    // Un 5 tecleado delante del punto queda pegado al 5: "15|.234", no "15.|234".
    expect(posicionTrasPuntos("15.234", 2, "15.234")).toBe(2);
    // Despues del retroceso sobre el punto: "1|.000.000".
    expect(posicionTrasPuntos("1000.000", 1, "1.000.000")).toBe(1);
  });
});

describe("sinPuntoBorrado", () => {
  it("retroceso sobre un punto borra el dígito de la izquierda", () => {
    // "12.|000.000" + Retroceso: el navegador deja "12000.000" con el cursor en 2.
    const r = sinPuntoBorrado("12.000.000", "12000.000", 2, "deleteContentBackward");
    expect(r).toEqual({ crudo: "1000.000", posicion: 1 });
    expect(ponerPuntos(r.crudo)).toBe("1.000.000");
  });

  it("suprimir sobre un punto borra el dígito de la derecha", () => {
    expect(sinPuntoBorrado("12.000.000", "12000.000", 2, "deleteContentForward")).toEqual({ crudo: "1200.000", posicion: 2 });
  });

  it("si no se borró un punto, no toca nada", () => {
    expect(sinPuntoBorrado("12.000", "12.00", 5, "deleteContentBackward")).toEqual({ crudo: "12.00", posicion: 5 });
    expect(sinPuntoBorrado("1.234", "1.2345", 6, "insertText")).toEqual({ crudo: "1.2345", posicion: 6 });
  });
});
