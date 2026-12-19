import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Anotacion } from "./comidasGuardadas";
import { aplicarEfectoAParte, coincidenciaDeSiempre, factoresDePorcion, sumarRazon, costoDeAnotacion, costoDeLaSemana, fraseDelCosto, conHueso, detalleDePagados, rindeDe, fraseDeCostoSemanal, gramosComprados, leerPrecioKg, UMBRAL_DE_PARCIAL } from "./comidas";
import { aCada100, CANTIDADES, describirPorcion, formatearCantidad, gramosDeUnidades, frasesDeMeta, momentoPorHora, recientesYFrecuentes, semana, fraseDeSemana, copiarAnotaciones, fuenteDe, leerGramos, totalDelDia, valoresPorGramos, validarTabla } from "./comidas";

/* Las cuentas de Mis comidas (openspec registro-de-comidas). */

const UMBRALES = { maximo_gramos: 100, maximo_suma_macros: 105, tolerancia_kcal_pct: 0.2, tolerancia_kcal: 15 };
const SUPREMA_COCIDA = { kcal: 165, proteinas: 31, hidratos: 0, grasas: 3.6 };

describe("validarTabla, con los mismos casos que api/nutricion.py", () => {
  const casos: { caso: string; tabla: Record<string, number>; valida: boolean }[] = JSON.parse(
    readFileSync("../api/fixtures/validacion_tablas.json", "utf-8"),
  );
  it.each(casos)("$caso", ({ tabla, valida }) => {
    expect(validarTabla(tabla, UMBRALES) === null).toBe(valida);
  });

  it("dice que las calorías no cierran", () => {
    expect(validarTabla({ kcal: 50, proteinas: 20, hidratos: 0, grasas: 10 }, UMBRALES)).toBe(
      "Las calorías no cierran con las proteínas, los hidratos y las grasas.",
    );
  });
});

describe("cantidades", () => {
  it("una suprema cocida de 150 g", () => {
    const v = valoresPorGramos(SUPREMA_COCIDA, 150);
    expect(Math.round(v.kcal)).toBe(248);
    expect(v.proteinas).toBe(46.5);
  });

  it("una barra por porción de 25 g", () => {
    expect(aCada100({ kcal: 100, proteinas: 5, hidratos: 12, grasas: 3.5 }, 25)).toEqual({ kcal: 400, proteinas: 20, hidratos: 48, grasas: 14 });
  });

  it.each([["0", null], ["5000", null], ["", null], ["12,5", null], ["-3", null], ["1", 1], ["2000", 2000], ["150", 150]])(
    "gramos %j",
    (texto, gramos) => expect(leerGramos(texto as string)).toBe(gramos),
  );

  it("el total del día suma cada anotación", () => {
    const total = totalDelDia([
      { por100: SUPREMA_COCIDA, gramos: 150 },
      { por100: { kcal: 60, proteinas: 3 }, gramos: 200 },
    ]);
    expect(total).toEqual({ kcal: 367.5, proteinas: 52.5, hidratos: 0, grasas: expect.closeTo(5.4) });
  });
});

describe("metas", () => {
  const total = { kcal: 2100, proteinas: 100, hidratos: 0, grasas: 0 };
  it("dice cuánto falta o se pasó", () => {
    expect(frasesDeMeta(total, { proteinas: 140, kcal: 2000 })).toEqual(["Te faltan 40 g de proteína", "Te pasaste 100 kcal"]);
    expect(frasesDeMeta(total, { proteinas: 100 })).toEqual(["Llegaste a tu meta de proteína"]);
  });
  it("sin metas no dice nada", () => expect(frasesDeMeta(total, {})).toEqual([]));
});

it("la fuente de una tabla de usuarios", () => {
  expect(fuenteDe("usuarios", 2)).toBe("Cargada por usuarios, coinciden 2 personas");
  expect(fuenteDe("usuarios", 1)).toBe("Cargada por usuarios, sin confirmar");
});

describe("anotar por unidad", () => {
  it("las cantidades van de media unidad a veinte", () => {
    expect(CANTIDADES[0]).toBe(0.5);
    expect(CANTIDADES[CANTIDADES.length - 1]).toBe(20);
    expect(CANTIDADES).toHaveLength(40);
  });

  it("dos bananas medianas son 236 g", () => {
    expect(gramosDeUnidades({ gramos: 118 }, 2)).toBe(236);
    expect(describirPorcion("Banana", "1 mediana", 2)).toBe("2 bananas medianas");
  });

  it("media palta son 101 g", () => {
    expect(gramosDeUnidades({ gramos: 201 }, 0.5)).toBe(101);
    expect(describirPorcion("Palta", "1 palta", 0.5)).toBe("½ palta");
  });

  it("dice cada cantidad como se dice", () => {
    expect([0.5, 1, 1.5, 2].map(formatearCantidad)).toEqual(["½", "1", "1½", "2"]);
    expect(describirPorcion("Tomate", "1 cherry", 3)).toBe("3 tomate cherry".replace("tomate", "tomates"));
    expect(describirPorcion("Limón (pulpa y jugo)", "1 limón", 2)).toBe("2 limones");
    expect(describirPorcion("Lechuga", "1 hoja grande", 4)).toBe("4 hojas grandes");
    expect(describirPorcion("Durazno", "1 mediano", 1)).toBe("1 durazno mediano");
    expect(describirPorcion("Morrón rojo", "1 grande", 2)).toBe("2 morrones rojos grandes");
  });
});

describe("metas de hidratos y grasas", () => {
  it("dice cuánto falta o se pasó en los cuatro", () => {
    const total = { kcal: 0, proteinas: 0, hidratos: 270, grasas: 40 };
    expect(frasesDeMeta(total, { hidratos: 250, grasas: 60 })).toEqual(["Te pasaste 20 g de hidratos", "Te faltan 20 g de grasas"]);
  });
});

describe("momentoPorHora", () => {
  const a = (h: number, m = 0) => momentoPorHora(new Date(2026, 11, 15, h, m));
  it("respeta los bordes", () => {
    expect(a(4, 59)).toBe("cena");
    expect(a(5, 0)).toBe("desayuno");
    expect(a(10, 59)).toBe("desayuno");
    expect(a(11, 0)).toBe("almuerzo");
    expect(a(15, 59)).toBe("almuerzo");
    expect(a(16, 0)).toBe("merienda");
    expect(a(19, 59)).toBe("merienda");
    expect(a(20, 0)).toBe("cena");
    expect(a(23, 30)).toBe("cena");
  });
});

const alimento = (id: string, nombre: string, gramos = 100, extra: Partial<Anotacion> = {}): Anotacion => ({
  id,
  nombre,
  origen: "corte",
  gramos,
  por100: { kcal: 100, proteinas: 10 },
  ...extra,
});

describe("recientesYFrecuentes", () => {
  const hoy = "2026-12-15";
  it("los recientes salen del más nuevo y traen los gramos de la última vez", () => {
    const dias = {
      "2026-12-13": [alimento("a", "Suprema", 150)],
      "2026-12-14": [alimento("b", "Banana", 120), alimento("c", "Suprema", 200)],
    };
    const { recientes } = recientesYFrecuentes(dias, hoy);
    expect(recientes.map((r) => [r.anotacion.nombre, r.anotacion.gramos])).toEqual([["Suprema", 200], ["Banana", 120]]);
  });
  it("hasta 8 y 8, sin repetir entre las dos listas", () => {
    const dias: Record<string, Anotacion[]> = {};
    for (let d = 1; d <= 14; d++) {
      const fecha = `2026-12-${String(d).padStart(2, "0")}`;
      dias[fecha] = [alimento(`${d}a`, `Comida ${d % 12}`), alimento(`${d}b`, `Otra ${d % 12}`)];
    }
    const { recientes, frecuentes } = recientesYFrecuentes(dias, hoy);
    expect(recientes).toHaveLength(8);
    expect(frecuentes.length).toBeLessThanOrEqual(8);
    const claves = new Set(recientes.map((r) => r.clave));
    expect(frecuentes.every((f) => !claves.has(f.clave))).toBe(true);
  });
  it("frecuentes: más días primero y, en empate, el más reciente", () => {
    const dias: Record<string, Anotacion[]> = {};
    const poner = (fecha: string, ...a: Anotacion[]) => (dias[fecha] = [...(dias[fecha] ?? []), ...a]);
    poner("2026-12-01", alimento("1", "Arroz"), alimento("2", "Pan"), alimento("3", "Huevo"));
    poner("2026-12-02", alimento("4", "Arroz"), alimento("5", "Pan"), alimento("6", "Huevo"));
    poner("2026-12-03", alimento("7", "Arroz"));
    for (let i = 4; i <= 11; i++) poner(`2026-12-${String(i).padStart(2, "0")}`, alimento(`n${i}`, `Nuevo ${i}`));
    const { frecuentes } = recientesYFrecuentes(dias, hoy);
    // Pan y Huevo empatan en 2 días; el más reciente de los dos (el último anotado) va primero.
    expect(frecuentes.map((f) => f.anotacion.nombre)).toEqual(["Arroz", "Huevo", "Pan"]);
    expect(frecuentes[0].dias).toBe(3);
  });
  it("lo de hace más de 30 días no cuenta", () => {
    const { recientes } = recientesYFrecuentes({ "2026-11-10": [alimento("a", "Viejo")], "2026-11-16": [alimento("b", "Justo")] }, hoy);
    expect(recientes.map((r) => r.anotacion.nombre)).toEqual(["Justo"]);
  });
  it("con y sin código: mismo código es el mismo alimento aunque cambie el nombre", () => {
    const dias = {
      "2026-12-13": [alimento("a", "Galletitas 300g", 30, { origen: "propio", codigo: "779" })],
      "2026-12-14": [alimento("b", "Galletitas surtidas", 40, { origen: "propio", codigo: "779" }), alimento("c", "Galletitas surtidas", 40, { origen: "propio" })],
    };
    const { recientes } = recientesYFrecuentes(dias, hoy);
    expect(recientes).toHaveLength(2);
    expect(recientes.find((r) => r.dias === 2)?.anotacion.gramos).toBe(40);
  });
});

describe("semana", () => {
  it("7 filas, null en los días vacíos y promedio de los anotados", () => {
    const dias = {
      "2026-12-15": [alimento("a", "A", 1000)],
      "2026-12-14": [alimento("b", "B", 1400)],
      "2026-12-10": [alimento("c", "C", 600)],
    };
    const s = semana(dias, "2026-12-15", "proteinas");
    expect(s.filas).toHaveLength(7);
    expect(s.filas[0].fecha).toBe("2026-12-09");
    expect(s.filas.filter((f) => f.valor === null)).toHaveLength(4);
    expect(s.anotados).toBe(3);
    expect(s.promedio).toBeCloseTo((100 + 140 + 60) / 3);
  });
  it("sin nada anotado no hay promedio", () => {
    expect(semana({}, "2026-12-15", "kcal").promedio).toBeNull();
  });
  it("la frase compara con la meta", () => {
    expect(fraseDeSemana({ filas: [], promedio: 132, anotados: 5 }, "proteinas", 140)).toBe(
      "Esta semana promediaste 132 g de proteína, 8 menos que tu meta (5 días anotados)",
    );
    expect(fraseDeSemana({ filas: [], promedio: 132, anotados: 1 }, "proteinas")).toBe("Esta semana promediaste 132 g de proteína (1 día anotado)");
  });
});

describe("copiarAnotaciones", () => {
  const ayer = [alimento("a", "Café", 200, { momento: "desayuno" }), alimento("b", "Pollo", 150, { momento: "almuerzo" })];
  it("copia con ids nuevos y suma sin reemplazar", () => {
    const hoy = [alimento("z", "Yogur", 100)];
    const { anotaciones, ids } = copiarAnotaciones(ayer, hoy);
    expect(anotaciones).toHaveLength(3);
    expect(anotaciones[0]).toBe(hoy[0]);
    expect(ids).toHaveLength(2);
    expect(ids.every((id) => !["a", "b", "z"].includes(id))).toBe(true);
    expect(anotaciones[1]).toMatchObject({ nombre: "Café", gramos: 200, momento: "desayuno", por100: ayer[0].por100 });
  });
  it("solo un momento", () => {
    const { anotaciones } = copiarAnotaciones(ayer, [], "desayuno");
    expect(anotaciones.map((a) => a.nombre)).toEqual(["Café"]);
  });
});

describe("el costo de lo que se come (openspec cuanto-te-cuesta-comer)", () => {
  const plano = (t: string | null) => t?.replace(/\s/g, " ") ?? null;
  const nota = (extra: Partial<Anotacion>): Anotacion => ({
    id: "a", nombre: "Algo", origen: "sepa", gramos: 100, por100: { kcal: 100, proteinas: 10, hidratos: 0, grasas: 0 }, ...extra,
  });

  it("la banana se paga con cáscara: 118 g comidos son 184 g pagados", () => {
    const banana = nota({ nombre: "Banana", origen: "fresco", gramos: 118, rinde: { desperdicio: 36 }, costo: { precio_kg: 2790, fuente: "tuyo" } });
    expect(Math.round(gramosComprados(banana))).toBe(184);
    expect(Math.round(costoDeAnotacion(banana) as number)).toBe(514);
  });

  it("la suprema al horno se paga cruda: 150 g cocidos son 207 g crudos", () => {
    const suprema = nota({
      origen: "corte", estado: "cocido", gramos: 150, por100: SUPREMA_COCIDA, rinde: { proteinaCruda: 22.5 }, costo: { precio_kg: 10000, fuente: "tuyo" },
    });
    expect(Math.round(gramosComprados(suprema))).toBe(207);
    expect(Math.round(costoDeAnotacion(suprema) as number)).toBe(2067);
  });

  it("sin el dato de la merma, los gramos tal cual", () => {
    expect(gramosComprados(nota({ estado: "cocido", gramos: 150, por100: SUPREMA_COCIDA }))).toBe(150);
    expect(gramosComprados(nota({ estado: "cocido", gramos: 150, por100: SUPREMA_COCIDA, rinde: { proteinaCruda: 0 } }))).toBe(150);
  });

  it("el yogur del súper: 200 g a $ 4.000 el kilo cuestan $ 800", () => {
    expect(costoDeAnotacion(nota({ gramos: 200, costo: { precio_kg: 4000, fuente: "sepa", cadena: "Dia" } }))).toBe(800);
  });

  it("sin precio no hay costo", () => {
    expect(costoDeAnotacion(nota({}))).toBeNull();
  });

  it("la frase de un día con casi todo con precio", () => {
    const con = (n: number, costo: number) => Array.from({ length: n }, () => nota({ gramos: 100, por100: { kcal: 0, proteinas: 12, hidratos: 0, grasas: 0 }, costo: { precio_kg: costo * 10, fuente: "tuyo" } }));
    const lista = [...con(8, 400), nota({ nombre: "Nalga", gramos: 100, por100: { kcal: 0, proteinas: 12, hidratos: 0, grasas: 0 }, costo: { precio_kg: 28000, fuente: "tuyo" } }), nota({})];
    // 8 x $ 400 + $ 2.800 = $ 6.000; 108 g de proteína de las 9 con precio
    expect(plano(fraseDelCosto(lista))).toBe("Comer hoy te costó $ 6.000 (9 de 10 con precio). 10 g de proteína: $ 556. Lo que más costó: Nalga, $ 2.800");
  });

  it("con menos de la mitad con precio, el total es parcial", () => {
    expect(UMBRAL_DE_PARCIAL).toBe(0.5);
    const lista = [nota({ gramos: 1000, costo: { precio_kg: 1000, fuente: "tuyo" } }), nota({ gramos: 1000, costo: { precio_kg: 1000, fuente: "tuyo" } }), ...Array.from({ length: 4 }, () => nota({}))];
    expect(plano(fraseDelCosto(lista))).toContain("Total parcial: solo 2 de 6 anotaciones tienen precio");
  });

  it("sin ninguna con precio no hay frase", () => {
    expect(fraseDelCosto([nota({})])).toBeNull();
    expect(fraseDelCosto([])).toBeNull();
  });

  it("la semana promedia solo los días con precio", () => {
    const dia = (costo: number) => [nota({ gramos: 1000, costo: { precio_kg: costo, fuente: "tuyo" } })];
    const dias = { "2026-12-15": dia(6000), "2026-12-14": dia(4000), "2026-12-13": [nota({})] };
    const s = costoDeLaSemana(dias, "2026-12-15");
    expect(s).toEqual({ promedio: 5000, dias: 2 });
    expect(plano(fraseDeCostoSemanal(s))).toBe("Comer te costó $ 5.000 por día en promedio (2 días con precio)");
    expect(fraseDeCostoSemanal(costoDeLaSemana({}, "2026-12-15"))).toBeNull();
  });

  it.each([["13.500", 13500], ["14000", 14000], ["99", null], ["200001", null], ["abc", null], ["", null]])("Tu precio %j", (texto, precio) => {
    expect(leerPrecioKg(texto as string)).toBe(precio);
  });
});


describe("tus porciones (openspec foto-del-plato-precisa)", () => {
  it("con menos de 3 correcciones no ajusta", () => {
    expect(factoresDePorcion({ fideos: [1.3, 1.3] })).toEqual({});
  });

  it("usa la mediana de las últimas correcciones", () => {
    expect(factoresDePorcion({ fideos: [1.3, 1.25, 1.35, 1.3] }).fideos).toBeCloseTo(1.3);
    expect(factoresDePorcion({ fideos: [1, 1, 1, 1, 1, 1.9, 1.9, 1.9, 1.9, 1.9, 1.9, 1.9] }).fideos).toBeGreaterThan(1.5); // solo las últimas 10
  });

  it("el factor queda entre 0,5 y 2", () => {
    expect(factoresDePorcion({ a: [5, 6, 7], b: [0.1, 0.2, 0.1] })).toEqual({ a: 2, b: 0.5 });
  });

  it("sumarRazon recuerda 10 y descarta lo que no sirve", () => {
    let r = {};
    for (let i = 0; i < 12; i++) r = sumarRazon(r, "x", 100, 100 + i);
    expect((r as Record<string, number[]>).x).toHaveLength(10);
    expect(sumarRazon({}, "x", 0, 100)).toEqual({});
    expect(sumarRazon({}, "x", 100, NaN)).toEqual({});
  });

  it("un cálculo de ejemplo: 200 g estimados con 30% de corrección dan 260 g", () => {
    const f = factoresDePorcion({ fideos: [1.3, 1.25, 1.35, 1.3] }).fideos;
    expect(Math.round(200 * f)).toBe(260);
  });
});

describe("tus comidas de siempre", () => {
  const anot = (nombre: string, gramos: number, momento: "almuerzo" | "cena" = "almuerzo"): Anotacion => ({
    id: nombre + gramos + Math.random(), nombre, origen: "fresco", gramos, momento, por100: SUPREMA_COCIDA,
  });
  const guardada = { id: "g", nombre: "Milanesa con puré", partes: [anot("Milanesa", 220), anot("Puré", 180)] };

  it("una comida guardada con las mismas partes, sin importar el orden ni las mayúsculas", () => {
    const r = coincidenciaDeSiempre(["puré", "MILANESA"], [guardada], {}, "2026-12-16");
    expect(r?.nombre).toBe("Milanesa con puré");
    expect(r?.origen).toBe("guardada");
    expect(r?.partes).toEqual([{ nombre: "Milanesa", gramos: 220 }, { nombre: "Puré", gramos: 180 }]);
  });

  it("otras partes, o más o menos, no coinciden", () => {
    expect(coincidenciaDeSiempre(["Milanesa"], [guardada], {}, "2026-12-16")).toBeNull();
    expect(coincidenciaDeSiempre(["Milanesa", "Puré", "Ensalada"], [guardada], {}, "2026-12-16")).toBeNull();
    expect(coincidenciaDeSiempre(["Milanesa", "Arroz"], [guardada], {}, "2026-12-16")).toBeNull();
    expect(coincidenciaDeSiempre([], [guardada], {}, "2026-12-16")).toBeNull();
  });

  it("una combinación anotada 3 veces en 30 días con los gramos de la última", () => {
    const dias = {
      "2026-12-01": [anot("Milanesa", 200), anot("Puré", 150)],
      "2026-12-08": [anot("Milanesa", 210), anot("Puré", 160)],
      "2026-12-14": [anot("Milanesa", 230), anot("Puré", 170)],
    };
    const r = coincidenciaDeSiempre(["Milanesa", "Puré"], [], dias, "2026-12-16");
    expect(r?.origen).toBe("frecuente");
    expect(r?.partes).toEqual([{ nombre: "Milanesa", gramos: 230 }, { nombre: "Puré", gramos: 170 }]);
  });

  it("2 veces, o hace más de 30 días, o en otro momento del día, no alcanza", () => {
    const dos = { "2026-12-08": [anot("Milanesa", 210), anot("Puré", 160)], "2026-12-14": [anot("Milanesa", 230), anot("Puré", 170)] };
    expect(coincidenciaDeSiempre(["Milanesa", "Puré"], [], dos, "2026-12-16")).toBeNull();
    const viejas = { "2026-10-01": [anot("Milanesa", 1), anot("Puré", 1)], "2026-10-08": [anot("Milanesa", 1), anot("Puré", 1)], "2026-10-14": [anot("Milanesa", 1), anot("Puré", 1)] };
    expect(coincidenciaDeSiempre(["Milanesa", "Puré"], [], viejas, "2026-12-16")).toBeNull();
    const mezcladas = { "2026-12-01": [anot("Milanesa", 1), anot("Puré", 1, "cena")], "2026-12-08": [anot("Milanesa", 1), anot("Puré", 1, "cena")], "2026-12-14": [anot("Milanesa", 1), anot("Puré", 1, "cena")] };
    expect(coincidenciaDeSiempre(["Milanesa", "Puré"], [], mezcladas, "2026-12-16")).toBeNull();
  });
});

describe("el efecto de una respuesta", () => {
  const parte = { estado: "crudo" as const, gramos: "200", gramosModelo: 200 };
  it("cambia el estado", () => expect(aplicarEfectoAParte(parte, { tipo: "estado", estado: "cocido" }).estado).toBe("cocido"));
  it("multiplica los gramos sin tocar lo que se aprende de la persona", () => {
    const r = aplicarEfectoAParte(parte, { tipo: "factor", factor: 0.5 });
    expect(r.gramos).toBe("100");
    expect(r.gramosModelo).toBe(100);
  });
  it("nada y sumar no cambian la parte", () => {
    expect(aplicarEfectoAParte(parte, { tipo: "nada" })).toBe(parte);
    expect(aplicarEfectoAParte(parte, { tipo: "sumar", clave: null, nombre: "x", gramos: 5 })).toBe(parte);
  });
  it("con gramos ilegibles no inventa", () => expect(aplicarEfectoAParte({ ...parte, gramos: "mucho" }, { tipo: "factor", factor: 2 }).gramos).toBe("mucho"));
});

describe("el hueso (openspec descontar-el-hueso)", () => {
  const POR100 = { kcal: 201, proteinas: 33.7, hidratos: 0, grasas: 6.4 };
  const OSOBUCO = { clave: "vaca-osobuco", nombre: "Osobuco", grupo: "Carne vacuna", hueso: 34, crudo: { ...POR100, proteinas: 21.8 } };
  const nota: Parameters<typeof costoDeAnotacion>[0] = { id: "1", nombre: "Osobuco", origen: "corte", estado: "cocido", gramos: 150, por100: POR100, costo: { precio_kg: 10000, fuente: "tuyo" } };

  it("cocido: primero a crudo y despues se suma el hueso", () => {
    const a = { ...nota, rinde: rindeDe(OSOBUCO, "corte") };
    expect(Math.round(costoDeAnotacion(a)!)).toBe(3513);
    expect(detalleDePagados(a)).toBe("crudo y con hueso, según la proteína");
  });
  it("lo guardado sin hueso no cambia; una copia lo suma", () => {
    const vieja = { ...nota, rinde: { proteinaCruda: 21.8 } };
    expect(Math.round(costoDeAnotacion(vieja)!)).toBe(2319);
    expect(Math.round(costoDeAnotacion(conHueso(vieja, [OSOBUCO]))!)).toBe(3513);
  });
  it("sin dato o fuera de un corte no se supone nada", () => {
    expect(conHueso(nota, [{ ...OSOBUCO, hueso: undefined }])).toBe(nota);
    expect(conHueso({ ...nota, origen: "sepa" }, [OSOBUCO]).rinde).toBeUndefined();
  });
});
