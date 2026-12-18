import { fileURLToPath, URL } from "node:url"
import { defineConfig } from "vitest/config"

export default defineConfig({
    plugins: [
        {
            // react-pdf reads fonts from disk under Node, so a .ttf import must give a file path, not Vite's /src URL.
            name: "ttf-as-file-path",
            enforce: "pre",
            load: (id) => (id.endsWith(".ttf") ? `export default ${JSON.stringify(id)}` : undefined),
        },
    ],
    resolve: {
        alias: {
            "@": fileURLToPath(new URL("./src", import.meta.url)),
        },
    },
    test: {
        environment: "node",
        include: ["test/unit/**/*.test.{ts,tsx}", "src/**/*.test.{ts,tsx}"],
        restoreMocks: true,
        setupFiles: ["./test/unit/setup.ts"],
        coverage: {
            include: ["src/**/*.{ts,tsx}"],
            exclude: ["src/**/*.test.{ts,tsx}", "src/features/chat-assistant/**"],
            reporter: ["text-summary"],
            thresholds: { lines: 83.61 },
        },
    },
})
