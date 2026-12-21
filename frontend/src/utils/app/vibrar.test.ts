import { afterEach, describe, expect, it, vi } from "vitest";
import { vibrar } from "./vibrar";

const impact = vi.fn();
const notification = vi.fn();
vi.mock("@capacitor/haptics", () => ({
  Haptics: { impact: (...a: unknown[]) => impact(...a), notification: (...a: unknown[]) => notification(...a) },
  ImpactStyle: { Light: "LIGHT" },
  NotificationType: { Success: "SUCCESS" },
}));

afterEach(() => {
  vi.unstubAllGlobals();
  impact.mockClear();
  notification.mockClear();
});

describe("vibrar", () => {
  it("en la web no hace nada", async () => {
    await vibrar("toque");
    expect(impact).not.toHaveBeenCalled();
  });
  it("en la app vibra suave al tocar y con exito al terminar", async () => {
    vi.stubGlobal("Capacitor", { isNativePlatform: () => true });
    await vibrar();
    await vibrar("exito");
    expect(impact).toHaveBeenCalledWith({ style: "LIGHT" });
    expect(notification).toHaveBeenCalledWith({ type: "SUCCESS" });
  });
});
