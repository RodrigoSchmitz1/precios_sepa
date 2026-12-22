import { describe, expect, it } from "vitest";
import { ESTADO_VACIO, conApodo, validarEstado, marcarVisto, silenciar, type EstadoAyudante } from "./almacen";
import { elegirConsejo, visto } from "./consejos";
import { proteinaPorComida } from "./contexto";
import { cumplimiento, focoDeLaSemana, lunesDe, proponerHabito, repasoDeSemana } from "./foco";
import { MENUS } from "./menus";
import { armarPlato, buscarAlimento, costoDeComer } from "./bases";
import { menusQueRinden, queComer } from "./opciones";
import { medianaDeUsuarios, referenciaVigente } from "./precios";
import { entender, responder } from "./preguntas";
import { reaccionAlAnotar } from "./reaccion";
import { BASES, PERFIL, REFERENCIA, comida, ctxDe } from "./pruebas";

const dia = (f: string, ...a: ReturnType<typeof comida>[]) => ({ [f]: a });

describe("proteina por comida", () => {
  it("0,4 g por kilo redondeado a 5, o 30 g sin peso", () => {
    expect(proteinaPorComida(75)).toBe(30);
    expect(proteinaPorComida(82)).toBe(35);
    expect(proteinaPorComida(null)).toBe(30);
  });
});

describe("menus que rinden", () => {
  it("todas las claves existen en las bases y los valores salen de ellas", () => {
    expect(MENUS.length).toBeGreaterThanOrEqual(20);
    for (const m of MENUS) {
      const plato = armarPlato(BASES, m.partes);
      expect(plato, m.id).not.toBeNull();
      expect(plato!.valores.kcal).toBeGreaterThan(0);
    }
  });
  it("sin ningun precio igual ofrece menus, sin costo", () => {
    const { opciones } = queComer(ctxDe(), { momento: "cena", kcalMax: 600, proteinaMin: 40 });
    expect(opciones.length).toBeGreaterThan(0);
    expect(opciones.every((o) => o.costo === null)).toBe(true);
  });
});

describe("¿Que ceno?", () => {
  it("hasta 3 cenas que entran en las kcal y suman la proteina, sin repetir principal", () => {
    const r = queComer(ctxDe(), { momento: "cena", kcalMax: 600, proteinaMin: 40 });
    expect(r.justo).toBe(true);
    expect(r.opciones.length).toBeLessThanOrEqual(3);
    for (const o of r.opciones) {
      expect(o.valores.kcal).toBeLessThanOrEqual(600);
      expect(o.valores.proteinas).toBeGreaterThanOrEqual(35);
    }
    expect(new Set(r.opciones.map((o) => o.principal)).size).toBe(r.opciones.length);
  });
  it("primero las comidas de siempre del usuario", () => {
    const guardada = { id: "g1", nombre: "Mi cena", partes: [comida("cena", 45, 450)] };
    const r = queComer(ctxDe({ guardadas: [guardada] }), { momento: "cena", kcalMax: 600, proteinaMin: 40 });
    expect(r.opciones[0].nombre).toBe("Mi cena");
  });
  it("un menu dice su costo solo si todas sus partes tienen precio", () => {
    const sin = menusQueRinden(ctxDe({ referencia: REFERENCIA }), "cena").find((o) => o.id === "milanesa-con-pure");
    expect(sin?.costo).toBeNull();
  });
  it("responde por el boton con ideas, sin decir cuántas calorías quedan", () => {
    const ctx = ctxDe({ hora: 19, metas: { kcal: 2000, proteinas: 140 }, dias: dia("2026-12-16", comida("almuerzo", 100, 1400)) });
    const r = responder(ctx, "que-ceno");
    expect(r.texto).toBe("Ideas para la cena:");
    expect(r.opciones?.length).toBeGreaterThan(0);
  });
});

describe("consejo de proteina en la cena", () => {
  const ctx = (extra = {}) =>
    ctxDe({ hora: 19, metas: { proteinas: 140 }, pesos: { "2026-12-16": 75 }, dias: dia("2026-12-16", comida("almuerzo", 95, 800)), ...extra });
  it("dice cuanto falta y propone opciones", () => {
    const c = elegirConsejo(ctx(), ESTADO_VACIO);
    expect(c?.id).toBe("proteina-cena");
    expect(c?.texto).toContain("45 g");
    expect(c?.opciones?.length).toBeGreaterThan(0);
  });
  it("no aplica si la cena ya esta anotada o falta menos de 25 g", () => {
    expect(elegirConsejo(ctxDe({ hora: 19, metas: { proteinas: 140 }, dias: dia("2026-12-16", comida("almuerzo", 95), comida("cena", 5)) }), ESTADO_VACIO)?.id).not.toBe("proteina-cena");
    expect(elegirConsejo(ctxDe({ hora: 19, metas: { proteinas: 140 }, dias: dia("2026-12-16", comida("almuerzo", 125)) }), ESTADO_VACIO)?.id).not.toBe("proteina-cena");
  });
});

describe("lo que llena con pocas calorias", () => {
  const base = { hora: 12, perfil: PERFIL, pesos: { "2026-12-16": 80 } };
  it("con precio de referencia vigente dice barato, con fuente y mes", () => {
    const c = elegirConsejo(ctxDe({ ...base, referencia: REFERENCIA, hoy: "2026-12-16" }), validarEstado({ silenciados: ["verduras"] }));
    const papa = c?.texto ?? "";
    expect(c?.id).toBe("llena-poco");
    if (papa.includes("papa")) {
      expect(papa).toContain("barato");
      expect(papa).toContain("noviembre");
      expect(papa).toContain("INDEC");
    }
  });
  it("sin precio nunca dice barato", () => {
    for (const hoy of ["2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19"]) {
      const c = elegirConsejo(ctxDe({ ...base, hoy }), ESTADO_VACIO);
      expect(c?.texto).not.toMatch(/barat/);
    }
  });
  it("una serie de hace mas de 2 meses no se usa", () => {
    expect(referenciaVigente({ ...REFERENCIA, mes: "2026-08" }, "2026-12-16")).toBeNull();
    expect(referenciaVigente({ ...REFERENCIA, mes: "2026-10" }, "2026-12-16")).not.toBeNull();
    const c = elegirConsejo(ctxDe({ ...base, referencia: { ...REFERENCIA, mes: "2026-08" } }), ESTADO_VACIO);
    expect(c?.texto).not.toMatch(/barat/);
  });
});

describe("precios de usuarios", () => {
  const reg = (usuario: string, precio: number, fecha = "2026-12-10") => ({ usuario, fecha, precio_kg: precio });
  it("con menos de 5 usuarios no hay mediana", () => {
    expect(medianaDeUsuarios([reg("a", 1000), reg("b", 1100), reg("c", 1200)], "2026-12-16")).toBeNull();
    expect(medianaDeUsuarios([reg("a", 1000), reg("a", 1100), reg("a", 1200), reg("b", 1), reg("c", 1), reg("d", 1)], "2026-12-16")).toBeNull();
  });
  it("con 5 usuarios distintos de los ultimos 30 dias, la mediana", () => {
    const r = [reg("a", 1000), reg("b", 1100), reg("c", 1200), reg("d", 5000), reg("e", 1300), reg("f", 100, "2026-10-01")];
    expect(medianaDeUsuarios(r, "2026-12-16")).toBe(1200);
  });
});

describe("elegidor", () => {
  const ctx = ctxDe({ hora: 18, dias: dia("2026-12-16", comida("almuerzo", 40, 500)) });
  it("no repite un consejo antes de 3 dias y respeta los silenciados", () => {
    const primero = elegirConsejo(ctx, ESTADO_VACIO)!;
    expect(primero).not.toBeNull();
    expect(elegirConsejo(ctx, marcarVisto(ESTADO_VACIO, primero.id, "2026-12-16"))?.id).toBe(primero.id);
    const ayer = marcarVisto(ESTADO_VACIO, primero.id, "2026-12-15");
    expect(visto(ayer, primero.id, "2026-12-16")).toBe(true);
    expect(elegirConsejo(ctx, ayer)?.id).not.toBe(primero.id);
    expect(visto(marcarVisto(ESTADO_VACIO, primero.id, "2026-12-12"), primero.id, "2026-12-16")).toBe(false);
    expect(elegirConsejo(ctx, silenciar(ESTADO_VACIO, primero.id))?.id).not.toBe(primero.id);
  });
  it("el texto es estable en el dia", () => {
    expect(elegirConsejo(ctx, ESTADO_VACIO)?.texto).toBe(elegirConsejo(ctx, ESTADO_VACIO)?.texto);
  });
  it("silenciar verduras muestra el siguiente", () => {
    const sin = elegirConsejo(ctxDe({ hora: 17, dias: dia("2026-12-16", comida("almuerzo", 40)) }), ESTADO_VACIO);
    expect(sin?.id).toBe("verduras");
    expect(elegirConsejo(ctxDe({ hora: 17, dias: dia("2026-12-16", comida("almuerzo", 40)) }), silenciar(ESTADO_VACIO, "verduras"))?.id).not.toBe("verduras");
  });
});

describe("reaccion al anotar", () => {
  it("festeja si llega a la proteina por comida", () => {
    const r = reaccionAlAnotar(ctxDe({ dias: dia("2026-12-16", comida("almuerzo", 34)) }), "almuerzo");
    expect(r?.texto).toBe("¡34 g de proteína en el almuerzo, sos un crack!");
    expect(r?.humor).toBe("festejando");
  });
  it("sugiere con que completar si no llega", () => {
    const r = reaccionAlAnotar(ctxDe({ dias: dia("2026-12-16", comida("almuerzo", 15)) }), "almuerzo");
    expect(r?.texto).toContain("faltan 15 g");
  });
  it("no festeja si viene comiendo muy poco", () => {
    const dias = { ...dia("2026-12-16", comida("almuerzo", 40)), ...dia("2026-12-15", comida("cena", 10, 800)), ...dia("2026-12-14", comida("cena", 10, 800)), ...dia("2026-12-13", comida("cena", 10, 800)) };
    const r = reaccionAlAnotar(ctxDe({ dias }), "almuerzo");
    expect(r?.texto).not.toContain("bien ahí");
    expect(r?.humor).toBe("alentando");
  });
});

describe("cuidados", () => {
  const poco = { ...dia("2026-12-15", comida("cena", 10, 900)), ...dia("2026-12-14", comida("cena", 10, 900)), ...dia("2026-12-13", comida("cena", 10, 900)) };
  it("con menos del minimo en 3 dias alienta a comer bien, sin retos ni profesionales", () => {
    const c = elegirConsejo(ctxDe({ hora: 12, dias: poco, perfil: PERFIL }), ESTADO_VACIO)!;
    expect(c.id).toBe("aliento");
    expect(c.humor).toBe("alentando");
    expect(`${c.texto} ${c.dato}`).not.toMatch(/médic|nutricionista|profesional|doctor|\breto\b|\bmal\b/i);
  });
  it("bloquea los consejos de bajar", () => {
    const c = elegirConsejo(ctxDe({ hora: 12, dias: poco, perfil: PERFIL }), ESTADO_VACIO);
    expect(c?.id).not.toBe("llena-poco");
  });
  it("menores, embarazo y lactancia: no hay consejos para bajar", () => {
    const menor = ctxDe({ hora: 12, perfil: { ...PERFIL, nacimiento: 2012 } });
    expect(menor.puedeBajar).toBe(false);
    expect(menor.objetivo).toBe("mantener");
    expect(elegirConsejo(menor, ESTADO_VACIO)?.id).not.toBe("llena-poco");
    const embarazo = ctxDe({ hora: 12, perfil: { ...PERFIL, embarazo_lactancia: true } });
    expect(elegirConsejo(embarazo, ESTADO_VACIO)?.id).not.toBe("llena-poco");
  });
  it("despues de un dia alto no hay consejo que hable de eso", () => {
    const c = elegirConsejo(ctxDe({ hora: 9, metas: { kcal: 2000 }, dias: dia("2026-12-15", comida("cena", 50, 2300)) }), ESTADO_VACIO);
    expect(c?.id).not.toBe("dia-alto");
    expect(c?.texto ?? "").not.toMatch(/te pasaste|\bmal\b|culpa/i);
  });
});

describe("foco de la semana", () => {
  const lunes = "2026-12-14"; // lunes
  const hoyLunes = (extra = {}) => ctxDe({ hoy: lunes, pesos: { "2026-12-01": 75 }, ...extra });
  const semanaPasada = () =>
    Object.fromEntries(["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12"].map((f) => [f, [comida("desayuno", 8, 300), comida("almuerzo", 35, 600), comida("cena", 35, 600)]]));
  it("lunesDe", () => {
    expect(lunesDe("2026-12-16")).toBe("2026-12-14");
    expect(lunesDe("2026-12-14")).toBe("2026-12-14");
    expect(lunesDe("2026-12-20")).toBe("2026-12-14");
  });
  it("propone el habito del desayuno cuando promedio 8 g", () => {
    expect(proponerHabito(hoyLunes({ dias: semanaPasada() }))).toBe("proteina-desayuno");
  });
  it("con pocos dias anotados propone anotar", () => {
    expect(proponerHabito(hoyLunes())).toBe("anotar");
  });
  it("repasa la semana en tres datos", () => {
    const r = repasoDeSemana(hoyLunes({ dias: semanaPasada(), metas: { proteinas: 140 } }));
    expect(r.anotados).toBe(6);
    expect(r.metaDeProteina).toBe(140);
    expect(r.proteinaPromedio).toBe(78);
  });
  it("lo aceptado se guarda por semana y vuelve a proponerse la semana siguiente", () => {
    const ctx = hoyLunes({ dias: semanaPasada() });
    expect(focoDeLaSemana(ctx, null).decidido).toBe(false);
    expect(focoDeLaSemana(ctx, { semana: lunes, habito: "verduras" })).toMatchObject({ decidido: true, habito: "verduras" });
    expect(focoDeLaSemana(ctx, { semana: "2026-12-07", habito: "verduras" }).decidido).toBe(false);
    expect(focoDeLaSemana(ctx, { semana: lunes, habito: null })).toMatchObject({ decidido: true, habito: null });
  });
  it("cuenta los dias que se cumplio", () => {
    const dias = Object.fromEntries(["2026-12-14", "2026-12-15", "2026-12-16"].map((f, i) => [f, [comida("desayuno", i === 1 ? 5 : 26)]]));
    expect(cumplimiento(ctxDe({ hoy: "2026-12-16", dias }), "proteina-desayuno")).toEqual({ cumplidos: 2, transcurridos: 3, de: 7 });
  });
});

describe("preguntas de texto libre", () => {
  const casos: [string, string | null][] = [
    ["que como a la noche", "que-ceno"],
    ["Qué ceno hoy?", "que-ceno"],
    ["QUE CENO", "que-ceno"],
    ["no se que cenar", "que-ceno"],
    ["como voy", "como-voy"],
    ["cómo vengo esta semana", "como-voy"],
    ["como me va?", "como-voy"],
    ["que me llena con pocas calorias", "llena"],
    ["algo que sacie", "llena"],
    ["que me llenaa", "llena"],
    ["que proteina barata hay", "proteina-barata"],
    ["proteinas baratas", "proteina-barata"],
    ["por que 30 g de proteina", "por-que-30"],
    ["porque tanta proteina", "por-que-30"],
    ["por que 30", "por-que-30"],
    ["cuanta proteina por comida", "por-que-30"],
    ["hola", null],
    ["", null],
    ["   ", null],
    ["<script>alert(1)</script>", null],
    ["<img src=x onerror=alert(1)>", null],
    ["constructor", null],
    ["__proto__", null],
    ["toString", null],
    ["'; DROP TABLE comidas;--", null],
    ["a".repeat(5000), null],
    ["😀😀😀", null],
    ["cuanto cuesta la leche", null],
    ["quiero bajar de peso", null],
    ["cena", "que-ceno"],
    ["que hay de cenaa", "que-ceno"],
    ["como esta el tiempo", null],
    ["resumen de mi semana", "como-voy"],
    ["decime algo", null],
    ["qué ceno? 😋", "que-ceno"],
    ["proteina", "proteina-barata"],
    ["por que tanta proteina por comida", "por-que-30"],
    ["MI PROGRESO", "como-voy"],
    ["pocas calorias", "llena"],
    ["noche", null],
  ];
  it.each(casos)("%s", (texto, id) => {
    const r = entender(texto);
    expect(r).toEqual(id === null ? { tipo: "ninguna" } : { tipo: "una", id });
  });
  it("lo que no se entiende ofrece los botones", () => {
    for (const t of ["hola", "", "constructor", "<script>alert(1)</script>", "cuanto cuesta la leche"]) expect(entender(t)).toEqual({ tipo: "ninguna" });
  });
  it("responde cada pregunta sin romper, con o sin datos", () => {
    for (const ctx of [ctxDe(), ctxDe({ perfil: PERFIL, pesos: { "2026-12-16": 80 }, referencia: REFERENCIA, metas: { kcal: 2000, proteinas: 140 } })]) {
      for (const id of ["que-ceno", "como-voy", "llena", "proteina-barata", "por-que-30"] as const) {
        const r = responder(ctx, id);
        expect(r.texto.length).toBeGreaterThan(0);
      }
    }
  });
  it("¿Por qué 30 g? usa el peso y cita la fuente", () => {
    const r = responder(ctxDe({ pesos: { "2026-12-16": 75 } }), "por-que-30");
    expect(r.texto).toContain("30 g por comida");
    expect(r.fuente).toContain("Schoenfeld");
  });
  it("Qué proteína barata hay no dice barato sin precios", () => {
    expect(responder(ctxDe(), "proteina-barata").texto).toContain("Sin precio no digo barato");
  });
});

describe("almacen", () => {
  it("valida lo que viene de afuera", () => {
    expect(validarEstado(null)).toEqual(ESTADO_VACIO);
    expect(validarEstado("x")).toEqual(ESTADO_VACIO);
    const e: EstadoAyudante = validarEstado({ mascota: "dragon", apodo: "<b>Pocha</b>".repeat(10), silenciados: ["a", 3, "a"], vistos: { a: "2026-12-01", b: "mal" }, foco: { semana: "2026-12-14", habito: "otro" } });
    expect(e.mascota).toBeNull();
    expect(e.apodo.length).toBeLessThanOrEqual(20);
    expect(e.apodo).not.toMatch(/[<>]/);
    expect(e.silenciados).toEqual(["a"]);
    expect(e.vistos).toEqual({ a: "2026-12-01" });
    expect(e.foco).toBeNull();
  });
});

describe("como se calcula", () => {
  it("cada consejo del catalogo tiene su explicacion y su fuente", async () => {
    const { CATALOGO } = await import("./consejos");
    const { COMO_SE_CALCULA } = await import("./fuentes");
    for (const r of CATALOGO) {
      const f = COMO_SE_CALCULA.find((x) => x.id === r.id);
      expect(f, r.id).toBeDefined();
      expect(f!.fuente.length).toBeGreaterThan(0);
    }
  });
});

describe("el apodo al principio", () => {
  const con = (apodo: string) => ({ ...ESTADO_VACIO, apodo });
  it("lo pone delante y baja la mayúscula; sin apodo no toca nada", () => {
    expect(conApodo(con("Rodri"), "Te faltan 30 g")).toBe("Rodri, te faltan 30 g");
    expect(conApodo(con("Rodri"), "¡Bien ahí!")).toBe("Rodri, ¡bien ahí!");
    expect(conApodo(con("Rodri"), "INDEC publicó precios")).toBe("Rodri, INDEC publicó precios");
    expect(conApodo(con(""), "Te faltan 30 g")).toBe("Te faltan 30 g");
  });
});

describe("el costo cuenta lo que se compra", () => {
  it("una fruta se paga con la cáscara y la carne cocida se compra cruda", () => {
    const banana = buscarAlimento(BASES, "fresco:banana", "crudo")!;
    expect(costoDeComer(banana, 640, 1000)).toBeCloseTo(1000, 0);
    const nalga = buscarAlimento(BASES, "corte:vaca-nalga", "cocido")!;
    expect(costoDeComer(nalga, 100, 1000)).toBeGreaterThan(100);
    const pollo = buscarAlimento(BASES, "corte:pollo-entero-con-piel", "crudo");
    expect(costoDeComer(pollo!, 680, 1000)).toBeCloseTo(1000, 0);
  });
});
