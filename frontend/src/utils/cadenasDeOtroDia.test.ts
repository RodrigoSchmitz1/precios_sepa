import { describe, expect, it } from "vitest";
import { ausentesDeLaZona, textoDeAusente, textoDePreciosViejos, etiquetaFechaPrecio, textoCadenasDeOtroDia } from "./cadenasDeOtroDia";
import { fechaCorta } from "./formato";

describe("fechaCorta", () => {
  it("dia y mes sin correrse por la zona horaria", () => {
    expect(fechaCorta("2026-11-10")).toBe("10/11");
    expect(fechaCorta("2026-01-01")).toBe("1/1");
  });

  it("sin fecha valida devuelve vacio", () => {
    for (const malo of [null, undefined, "", "2026-13-01", "2026-11-xx", "2026-11-00"]) {
      expect(fechaCorta(malo)).toBe("");
    }
  });
});

describe("textoCadenasDeOtroDia", () => {
  const datos = (ausentes: { cadena: string; ultimo_precio: string }[]) => ({
    fecha_datos: "2026-12-27",
    cadenas: [],
    ausentes,
  });

  it("sin ausentes no hay aviso", () => {
    expect(textoCadenasDeOtroDia(datos([]))).toBeNull();
    expect(textoCadenasDeOtroDia(null)).toBeNull();
    // API anterior sin el campo.
    expect(textoCadenasDeOtroDia({ fecha_datos: "2026-12-27", cadenas: [] })).toBeNull();
  });

  it("una arrastrada dentro del tope no se avisa", () => {
    expect(
      textoCadenasDeOtroDia({
        fecha_datos: "2026-12-23",
        cadenas: [{ cadena: "Coto", fecha_precio: "2026-12-19" }],
        ausentes: [],
      })
    ).toBeNull();
  });

  it("una ausente", () => {
    expect(textoCadenasDeOtroDia(datos([{ cadena: "Coto", ultimo_precio: "2026-12-19" }]))).toBe(
      "Sin Coto en la comparación: su último precio en SEPA es del 19/12."
    );
  });

  it("varias con distinta fecha", () => {
    const texto = textoCadenasDeOtroDia(
      datos([
        { cadena: "Coto", ultimo_precio: "2026-12-19" },
        { cadena: "Dia", ultimo_precio: "2026-12-18" },
      ])
    );
    expect(texto).toBe("Sin Coto y Dia en la comparación. Último precio en SEPA: Coto el 19/12 y Dia el 18/12.");
  });
});

describe("ausentesDeLaZona", () => {
  const d = { fecha_datos: "2026-12-30", cadenas: [], ausentes: [{ cadena: "Coto", ultimo_precio: "2026-12-19" }] };
  it("solo las que tienen sucursal en la zona", () => {
    expect(ausentesDeLaZona(d, ["Dia", "Coto"])).toHaveLength(1);
    expect(ausentesDeLaZona(d, ["Dia"])).toHaveLength(0);
    expect(ausentesDeLaZona(d, null)).toHaveLength(0);
    expect(ausentesDeLaZona(null, ["Coto"])).toHaveLength(0);
  });
  it("dice desde cuándo", () => {
    expect(textoDeAusente(d.ausentes[0])).toBe("Coto no publica sus precios desde el 19/12. Cuando vuelva a publicarlos, los ves acá.");
  });
});

describe("precios viejos", () => {
  const coto = { cadena: "Coto", ultimo_precio: "2026-12-19", con_precios: true };
  it("con precios, el cartel dice de qué día son", () => {
    expect(textoDeAusente(coto)).toBe("Precios del 19/12. Coto no los actualiza desde ese día y pueden haber cambiado.");
  });
  it("dos súper que faltan dicen cada uno su fecha", () => {
    expect(textoDeAusente({ ...coto, cadena: "Comodin", ultimo_precio: "2026-12-18" })).toContain("Precios del 18/12. Comodín");
    expect(textoDePreciosViejos("Coto", "2026-12-19")).toContain("Precios del 19/12. Coto");
  });
});

describe("etiquetaFechaPrecio", () => {
  it("solo marca el precio que no es del dia", () => {
    expect(etiquetaFechaPrecio("2026-11-10", "2026-11-11")).toBe("precio del 10/11");
    expect(etiquetaFechaPrecio("2026-11-11", "2026-11-11")).toBeNull();
    // API anterior sin la columna: no se marca nada.
    expect(etiquetaFechaPrecio(undefined, "2026-11-11")).toBeNull();
  });
});
