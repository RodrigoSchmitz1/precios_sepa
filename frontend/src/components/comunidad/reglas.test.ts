import { describe, expect, it } from "vitest";
import { diasEntre, fechaCorta, hoyEnBuenosAires, sumarDias, textoDeCierre, validarLink } from "./reglas";

describe("fechas", () => {
  it("el dia es el de Buenos Aires", () => {
    expect(hoyEnBuenosAires(new Date(Date.UTC(2026, 11, 23, 2, 0)))).toBe("2026-12-22");
  });
  it("suma y resta cruzando el anio", () => {
    expect(sumarDias("2026-12-22", 24)).toBe("2027-01-15");
    expect(sumarDias("2027-01-01", -1)).toBe("2026-12-31");
    expect(diasEntre("2026-12-22", "2027-01-15")).toBe(24);
    expect(fechaCorta("2027-01-05")).toBe("05/01");
  });
  it("dice en cuanto cierra", () => {
    expect([-1, 0, 1, 24].map(textoDeCierre)).toEqual(["Cerrado", "Cierra hoy", "Cierra en 1 día", "Cierra en 24 días"]);
  });
});

describe("validarLink", () => {
  it.each([
    ["https://www.instagram.com/reel/Cx1_ab-9/", "https://www.instagram.com/reel/Cx1_ab-9/", "Instagram"],
    ["instagram.com/p/abc", "https://instagram.com/p/abc", "Instagram"],
    ["https://www.instagram.com/reel/abc?igsh=quien&utm_source=x#h", "https://www.instagram.com/reel/abc", "Instagram"],
    ["https://www.tiktok.com/@ro.schm/video/7301234", "https://www.tiktok.com/@ro.schm/video/7301234", "TikTok"],
    ["https://vm.tiktok.com/ZMabc123/", "https://vm.tiktok.com/ZMabc123/", "TikTok"],
    ["  tiktok.com/t/ZMabc  ", "https://tiktok.com/t/ZMabc", "TikTok"],
  ])("acepta %s", (texto, link, red) => {
    expect(validarLink(texto)).toEqual({ link, red });
  });
  it.each([
    "",
    "https://google.com",
    "https://instagram.com.otrositio.com/reel/1",
    "https://otrositio.com/instagram.com/reel/1",
    "https://instagram.com@otrositio.com/reel/1",
    "javascript:alert(1)",
    "javascript://instagram.com/reel/1",
    "http://instagram.com/reel/1",
    "https://www.instagram.com/changuito/",
    "https://www.tiktok.com/@changuito",
    "https://www.tiktok.com/",
    "mira instagram.com/reel/1",
  ])("rechaza %s", (texto) => {
    expect(validarLink(texto)).toBeNull();
  });
});
