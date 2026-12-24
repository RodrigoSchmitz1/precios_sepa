// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { kcalDeActividad, kilometros, leerActividad, titulo, type Actividad } from "./actividad";
import { anotarActividad, borrarActividad, borrarTodo, leerActividades } from "./comidasGuardadas";

const corrida: Actividad = { id: "a", fecha: "2026-12-22", que: "correr", minutos: 30, ritmo: 360, kg: 80 };

beforeEach(() => localStorage.clear());
afterEach(() => localStorage.clear());

describe("caminatas y corridas", () => {
  it("una corrida de 30 minutos a 6:00 son 5 km y unas 400 kcal con 80 kg", () => {
    expect(titulo(corrida)).toBe("Corriste 30 min a 6:00 por km");
    expect(kilometros(corrida)).toBe(5);
    expect(kcalDeActividad(corrida)).toBe(400);
    expect(kcalDeActividad({ ...corrida, que: "caminar", ritmo: 720 })).toBe(100);
  });

  it("sin peso no hay calorías, y el peso anotado con ella le gana al de ahora", () => {
    expect(kcalDeActividad({ ...corrida, kg: undefined })).toBeNull();
    expect(kcalDeActividad({ ...corrida, kg: undefined }, 60)).toBe(300);
    expect(kcalDeActividad(corrida, 60)).toBe(400);
  });

  it("fuera de rango dice el rango", () => {
    expect(leerActividad("caminar", "30", "3", "00")).toEqual({ motivo: "El ritmo para caminar va de 8:00 a 20:00 por km." });
    expect(leerActividad("correr", "0", "6", "")).toEqual({ motivo: "El tiempo va de 1 a 600 minutos." });
    expect(leerActividad("correr", "30", "5", "75")).toHaveProperty("motivo");
    expect(leerActividad("correr", "30", "5", "")).toEqual({ minutos: 30, ritmo: 300 });
  });

  it("se anota, se borra y 'borrar todo' se las lleva", () => {
    anotarActividad(corrida);
    anotarActividad(corrida);
    expect(leerActividades()).toHaveLength(2);
    borrarActividad(leerActividades()[0].id);
    expect(leerActividades()).toHaveLength(1);
    borrarTodo();
    expect(leerActividades()).toEqual([]);
  });
});
