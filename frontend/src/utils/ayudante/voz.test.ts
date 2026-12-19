import { describe, expect, it } from "vitest";
import { entenderPedido } from "./voz";

describe("lo que se le dice al ayudante", () => {
  it("una orden de anotar va a la comida, sin la orden", () => {
    expect(entenderPedido("Anotá dos huevos")).toEqual({ tipo: "anotar", texto: "dos huevos" });
    expect(entenderPedido("cené pollo con arroz")).toEqual({ tipo: "anotar", texto: "cené pollo con arroz" });
  });

  it("una pregunta conocida se responde", () => {
    expect(entenderPedido("¿qué ceno?")).toEqual({ tipo: "preguntar", pregunta: "que-ceno" });
  });

  it("lo que no es una pregunta se toma como comida", () => {
    expect(entenderPedido("una banana")).toEqual({ tipo: "anotar", texto: "una banana" });
  });
});
