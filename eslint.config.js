import js from "@eslint/js"
import globals from "globals"
import reactHooks from "eslint-plugin-react-hooks"
import reactRefresh from "eslint-plugin-react-refresh"
import tseslint from "typescript-eslint"
import { defineConfig, globalIgnores } from "eslint/config"

const mantineStyleInjectors = {
    name: "@mantine/core",
    importNames: ["MantineProvider", "InlineStyles", "AppShell", "Flex", "Grid", "GridCol", "SimpleGrid"],
    message:
        "These Mantine exports write a <style> element at runtime. The theme's CSS variables ship in src/app/theme.css and the one MantineProvider lives in src/app/main.tsx; lay out in a CSS module.",
}

const mantineStyleProps =
    "m|mt|mb|ml|mr|ms|me|mis|mie|mx|my|p|pt|pb|pl|pr|ps|pe|pis|pie|px|py|bd|bdrs|bg|c|opacity|ff|fz|fw|lts|ta|lh|fs|tt|td|w|miw|maw|h|mih|mah|bgsz|bgp|bgr|bga|pos|top|left|bottom|right|inset|display|flex"

const mantineStyleElementProps = {
    "no-restricted-syntax": [
        "error",
        {
            selector: "JSXAttribute[name.name=/^(hiddenFrom|visibleFrom)$/]",
            message:
                "hiddenFrom and visibleFrom need classes Mantine writes in a <style> element at runtime; hide by breakpoint in a CSS module.",
        },
        {
            selector: `JSXAttribute[name.name=/^(${mantineStyleProps})$/][value.expression.type="ObjectExpression"]`,
            message:
                "A responsive Mantine style prop writes a <style> element at runtime; set breakpoint styles in a CSS module.",
        },
    ],
}

const banImports = (layers = []) => ({
    "no-restricted-imports": [
        "error",
        {
            paths: [mantineStyleInjectors],
            patterns: layers.length
                ? [
                      {
                          regex: `^(@/|(\\.\\./)+)(${layers.join("|")})(/|$)`,
                          message: `Imports go down the layers (app and widgets, features, entities, shared): this file may not import from ${layers.join(", ")}.`,
                      },
                  ]
                : [],
        },
    ],
})

export default defineConfig([
    globalIgnores([
        "dist",
        "coverage",
        "playwright-report",
        "test-results",
        ".agents/**",
        "task-area/**",
        "src/features/chat-assistant/**",
        "test/parked/**",
    ]),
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
    { files: ["src/**/*.{ts,tsx}"], ignores: ["src/app/main.tsx"], rules: banImports() },
    { files: ["src/**/*.{ts,tsx}"], rules: mantineStyleElementProps },
    { files: ["src/shared/**/*.{ts,tsx}"], rules: banImports(["entities", "features", "widgets", "app"]) },
    { files: ["src/entities/**/*.{ts,tsx}"], rules: banImports(["features", "widgets", "app"]) },
    { files: ["src/features/**/*.{ts,tsx}"], rules: banImports(["widgets", "app"]) },
])
