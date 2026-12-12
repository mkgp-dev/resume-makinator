import js from "@eslint/js"
import globals from "globals"
import reactHooks from "eslint-plugin-react-hooks"
import reactRefresh from "eslint-plugin-react-refresh"
import tseslint from "typescript-eslint"
import { defineConfig, globalIgnores } from "eslint/config"

const banLayers = (layers) => ({
    "no-restricted-imports": [
        "error",
        {
            patterns: [
                {
                    regex: `^(@/|(\\.\\./)+)(${layers.join("|")})(/|$)`,
                    message: `Imports go down the layers (app and widgets, features, entities, shared): this file may not import from ${layers.join(", ")}.`,
                },
            ],
        },
    ],
})

export default defineConfig([
    globalIgnores(["dist", "coverage", "playwright-report", "test-results", ".agents/**", "task-area/**"]),
    {
        files: ["**/*.{ts,tsx}"],
        extends: [
            js.configs.recommended,
            tseslint.configs.recommended,
            reactHooks.configs.flat.recommended,
            reactRefresh.configs.vite,
        ],
        languageOptions: {
            ecmaVersion: "latest",
            sourceType: "module",
            globals: globals.browser,
        },
        rules: {
            "@typescript-eslint/consistent-type-imports": [
                "error",
                {
                    prefer: "type-imports",
                    fixStyle: "inline-type-imports",
                },
            ],
            "@typescript-eslint/no-unused-vars": [
                "error",
                {
                    argsIgnorePattern: "^_",
                    varsIgnorePattern: "^_",
                },
            ],
        },
    },
    {
        files: ["playwright.config.ts", "vite.config.ts", "test/**/*.{ts,tsx}"],
        languageOptions: {
            globals: globals.node,
        },
    },
    { files: ["src/shared/**/*.{ts,tsx}"], rules: banLayers(["entities", "features", "widgets", "app"]) },
    { files: ["src/entities/**/*.{ts,tsx}"], rules: banLayers(["features", "widgets", "app"]) },
    { files: ["src/features/**/*.{ts,tsx}"], rules: banLayers(["widgets", "app"]) },
])
