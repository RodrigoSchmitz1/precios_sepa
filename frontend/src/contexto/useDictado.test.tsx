// @vitest-environment jsdom
import { act, useEffect } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SEGUNDOS_DE_SILENCIO, textoDeResultados, useDictado, type Reconocedor } from "./useDictado";

/* El dictado con el reconocimiento de voz del navegador (openspec dictar-la-lista). */

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const voces: { ultima: VozFalsa | null } = { ultima: null };
class VozFalsa implements Reconocedor {
  lang = "";
  continuous = false;
  interimResults = false;
  maxAlternatives = 0;
  onresult: Reconocedor["onresult"] = null;
  onerror: Reconocedor["onerror"] = null;
  onend: Reconocedor["onend"] = null;
  arrancado = false;
  constructor() {
    voces.ultima = this;
  }
  start() {
    this.arrancado = true;
  }
  stop() {
    this.onend?.();
  }
  abort() {}
  decir(...partes: [string, boolean][]) {
    const results = partes.map(([t, isFinal]) => ({ isFinal, 0: { transcript: t }, length: 1 }));
    this.onresult?.({ results });
  }
}

const resultado: { dicho: string[] } = { dicho: [] };
const enUso: { api: ReturnType<typeof useDictado> | null } = { api: null };
function Uso() {
  const api = useDictado((t) => resultado.dicho.push(t));
  useEffect(() => {
    enUso.api = api;
  });
  return null;
}

let contenedor: HTMLDivElement;
let raiz: Root;
beforeEach(() => {
  resultado.dicho = [];
  voces.ultima = null;
  contenedor = document.createElement("div");
  raiz = createRoot(contenedor);
});
afterEach(() => {
  act(() => raiz.unmount());
  delete (window as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
  vi.useRealTimers();
});

describe("useDictado", () => {
  it("sin la función del navegador no está disponible", () => {
    act(() => raiz.render(<Uso />));
    expect(enUso.api!.disponible).toBe(false);
  });

  it("escucha en es-AR, muestra lo parcial y al terminar entrega el texto", () => {
    (window as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition = VozFalsa;
    act(() => raiz.render(<Uso />));
    expect(enUso.api!.disponible).toBe(true);
    act(() => enUso.api!.empezar());
    expect(voces.ultima!.lang).toBe("es-AR");
    expect(voces.ultima!.interimResults).toBe(true);
    expect(enUso.api!.estado).toBe("escuchando");
    act(() => voces.ultima!.decir(["dos leches", true], ["fideos y", false]));
    expect(enUso.api!.parcial).toBe("dos leches fideos y");
    act(() => enUso.api!.terminar());
    expect(enUso.api!.estado).toBe("quieto");
    expect(resultado.dicho).toEqual(["dos leches fideos y"]);
  });

  it("los resultados repetidos de Safari no se duplican", () => {
    (window as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition = VozFalsa;
    act(() => raiz.render(<Uso />));
    act(() => enUso.api!.empezar());
    act(() => voces.ultima!.decir(["leche", true]));
    act(() => voces.ultima!.decir(["leche", true], ["yerba", true]));
    act(() => enUso.api!.terminar());
    expect(resultado.dicho).toEqual(["leche yerba"]);
  });

  it("corta solo después de unos segundos de silencio", () => {
    vi.useFakeTimers();
    (window as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition = VozFalsa;
    act(() => raiz.render(<Uso />));
    act(() => enUso.api!.empezar());
    act(() => voces.ultima!.decir(["yerba", true]));
    act(() => vi.advanceTimersByTime(SEGUNDOS_DE_SILENCIO * 1000 + 10));
    expect(resultado.dicho).toEqual(["yerba"]);
  });

  it("sin permiso lo dice y no entrega nada", () => {
    (window as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition = VozFalsa;
    act(() => raiz.render(<Uso />));
    act(() => enUso.api!.empezar());
    act(() => {
      voces.ultima!.onerror?.({ error: "not-allowed" });
      voces.ultima!.onend?.();
    });
    expect(enUso.api!.error).toMatch(/permiso/);
    expect(resultado.dicho).toEqual([]);
  });
});

describe("textoDeResultados", () => {
  it("junta todo y limpia espacios", () => {
    const r = [
      { isFinal: true, 0: { transcript: " leche " }, length: 1 },
      { isFinal: false, 0: { transcript: "fideos" }, length: 1 },
    ];
    expect(textoDeResultados(r)).toBe("leche fideos");
  });
});
