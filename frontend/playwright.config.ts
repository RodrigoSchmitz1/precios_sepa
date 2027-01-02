/*
  Los recorridos completos (openspec recorrido-completo-probado).

    npm run e2e        API y frontend locales, con cuentas de prueba y ticket falso
    npm run e2e:prod   contra produccion, sin escribir nada (playwright.prod.config.ts)

  Con E2E_BASE se prueba contra esa direccion y no se levanta nada.
  Puertos propios (8011 y 5191) para no chocar con los servidores de desarrollo.
*/
import { defineConfig, devices } from "@playwright/test"

const BASE_LOCAL = "http://localhost:5191"
const API_LOCAL = "http://127.0.0.1:8011"
const base = process.env.E2E_BASE ?? BASE_LOCAL
const local = !process.env.E2E_BASE

export default defineConfig({
  testDir: "./e2e",
  outputDir: "./test-results",
  // Una sola API con las cuentas en memoria y las lecturas de los marts: de a uno.
  workers: 1,
  timeout: 300_000,
  // Un locator que no aparece falla en 30 s, no al final del recorrido.
  expect: { timeout: 30_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    actionTimeout: 30_000,
    baseURL: base,
    locale: "es-AR",
    timezoneId: "America/Argentina/Buenos_Aires",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "iphone", use: { ...devices["iPhone 11 Pro Max"], viewport: { width: 414, height: 896 } } },
    { name: "android", use: { ...devices["Pixel 7"], viewport: { width: 375, height: 812 } } },
  ],
  webServer: local
    ? [
        {
          // Se levanta de cero en cada corrida: las cuentas de prueba viven en memoria.
          command: "venv\\Scripts\\python.exe -m uvicorn servidor_e2e:app --host 127.0.0.1 --port 8011",
          cwd: "../api",
          url: `${API_LOCAL}/api/health`,
          reuseExistingServer: false,
          timeout: 120_000,
          env: {
            CUENTAS_ACTIVAS: "1",
            CUENTAS_ALMACEN: "memoria",
            CUENTAS_TOKENS_DE_PRUEBA: "1",
            FOTOS_DE_TICKETS: "1",
            TICKETS_FALSOS: "1",
            // En prueba: solo lo ve el recorrido que entra con #probar-cuentas.
            AVISOS_PROMOS: "prueba",
            AVISOS_VAPID_PUBLICA: "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8",
            AVISOS_IDENTIDAD: "tarea@prueba.iam.gserviceaccount.com",
            AVISOS_AUDIENCIA: `${API_LOCAL}/api/avisos/enviar`,
            ORIGENES_PERMITIDOS: BASE_LOCAL,
          },
        },
        {
          command: "npm run dev -- --mode e2e --port 5191 --strictPort",
          url: BASE_LOCAL,
          reuseExistingServer: false,
          env: { VITE_API_URL: `${API_LOCAL}/api`, VITE_CUENTAS_PRUEBA: "1" },
        },
      ]
    : undefined,
})
