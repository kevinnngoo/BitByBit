import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Compiles and runs every Java verification program with a local JDK.
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["src/**/*.verify.test.ts", "supabase/**/*.verify.test.ts"],
    testTimeout: 300_000,
  },
});
