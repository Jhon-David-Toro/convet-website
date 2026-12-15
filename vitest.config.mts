import react from "@vitejs/plugin-react";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: { tsconfigPaths: true, alias: { "server-only": new URL("./src/test/serverOnly.ts", import.meta.url).pathname } },
  test: {
    exclude: [...configDefaults.exclude, ".features-gen/**", "e2e/**"],
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    css: false,
    pool: "vmThreads",
    testTimeout: 15000,
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.test.{ts,tsx}", "src/**/*.types.ts", "src/**/index.ts", "src/app/**", "src/test/**"],
      reporter: ["text-summary", "html", "json"],
    },
  },
});
