import { describe, expect, it } from "vitest";
import { debeRecargar } from "./piezaVieja";

/* Pieza diferida de un deploy anterior (404 despues de desplegar). */
function almacenFalso() {
  const datos = new Map<string, string>();
  return { getItem: (k: string) => datos.get(k) ?? null, setItem: (k: string, v: string) => void datos.set(k, v) };
}

describe("debeRecargar", () => {
  it("recarga la primera vez", () => {
    expect(debeRecargar(1_000_000, almacenFalso())).toBe(true);
  });

  it("si vuelve a fallar enseguida no recarga de nuevo (sin conexión sería un bucle)", () => {
    const a = almacenFalso();
    expect(debeRecargar(1_000_000, a)).toBe(true);
    expect(debeRecargar(1_010_000, a)).toBe(false);
  });

  it("pasado el rato, otro deploy puede recargar de nuevo", () => {
    const a = almacenFalso();
    debeRecargar(1_000_000, a);
    expect(debeRecargar(1_040_000, a)).toBe(true);
  });

  it("sin almacenamiento no recarga", () => {
    const roto = {
      getItem: () => {
        throw new Error("bloqueado");
      },
      setItem: () => undefined,
    };
    expect(debeRecargar(1_000_000, roto)).toBe(false);
  });
});
