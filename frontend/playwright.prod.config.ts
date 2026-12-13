/* La suite contra produccion: solo lo que puede hacer un visitante sin cuenta. */
process.env.E2E_BASE ??= "https://precios-sepa-api-803135877045.us-central1.run.app"

export default (await import("./playwright.config.ts")).default
