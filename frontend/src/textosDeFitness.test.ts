import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/*
  Calorias y peso como dato (openspec fitness-progreso-y-cuidado): ningun texto
  de Fitness dice cuantas calorias quedan o sobran, ni señala el ritmo del peso.
*/

const SRC = join(__dirname);
const CARPETAS = ["components/fitness", "components/comidas", "components/ayudante", "utils/ayudante"];
const SUELTOS = ["utils/comidas.ts", "utils/objetivo.ts", "pages/FitnessPage.tsx"];
const PROHIBIDO = [/te quedan?\b.{0,80}?(kcal|calor)/i, /lo que te queda\b/i, /te pasaste/i, /al rev[eé]s de tu/i, /quedan?["'`]?\s*\}?\s*<br/i];

const archivos = [
  ...CARPETAS.flatMap((c) => readdirSync(join(SRC, c), { withFileTypes: true }).filter((e) => e.isFile() && /\.tsx?$/.test(e.name) && !e.name.includes(".test.")).map((e) => `${c}/${e.name}`)),
  ...SUELTOS,
];
const sinComentarios = (codigo: string) => codigo.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

describe("los textos de Fitness", () => {
  it("no dicen cuántas calorías quedan o sobran, ni van contra quien anota", () => {
    const hallados = archivos.flatMap((a) => {
      const codigo = sinComentarios(readFileSync(join(SRC, a), "utf-8"));
      return PROHIBIDO.flatMap((p) => (p.test(codigo) ? [`${a}: ${p.exec(codigo)![0]}`] : []));
    });
    expect(hallados).toEqual([]);
  });
});
