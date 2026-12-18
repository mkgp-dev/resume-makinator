import { fileURLToPath, URL } from "node:url"
import { defineConfig, type Plugin } from "vite"
import react from "@vitejs/plugin-react"

const allowDevServerStyles: Plugin = {
    name: "allow-dev-server-styles",
    apply: "serve",
    transformIndexHtml: (html) => html.replace("style-src 'self'", "style-src 'self' 'unsafe-inline'"),
}

export default defineConfig({
    plugins: [react(), allowDevServerStyles],
    resolve: {
        alias: {
            "@": fileURLToPath(new URL("./src", import.meta.url)),
        },
    },
    build: {
        assetsInlineLimit: (filePath) => (filePath.endsWith(".woff2") ? false : undefined),
    },
})
