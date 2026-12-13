import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import { configDefaults, defineConfig } from "vitest/config"

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // e2e/ son los recorridos de Playwright (npm run e2e), no tests de Vitest.
  test: { exclude: [...configDefaults.exclude, "e2e/**"] },
})
