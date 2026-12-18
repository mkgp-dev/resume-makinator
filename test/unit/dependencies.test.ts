import { builtinModules } from "node:module"
import { describe, expect, it } from "vitest"
import pkg from "../../package.json"

const sources = import.meta.glob<string>(["/src/**/*.{ts,tsx}", "!/src/features/chat-assistant/**"], {
    eager: true,
    query: "?raw",
    import: "default",
})
const declared = new Set([...Object.keys(pkg.dependencies), ...Object.keys(pkg.devDependencies)])

const packageName = (specifier: string) =>
    specifier
        .split("/")
        .slice(0, specifier.startsWith("@") ? 2 : 1)
        .join("/")

describe("package.json", () => {
    it("declares every package that src imports", () => {
        const undeclared = Object.entries(sources).flatMap(([file, code]) =>
            [...code.matchAll(/(?:\bfrom[ \t]+|^import[ \t]+|\bimport\()["']([^"'./\s][^"'\s]*)["']/gm)]
                .map(([, specifier]) => specifier)
                .filter((specifier) => !specifier.startsWith("@/") && !specifier.startsWith("node:"))
                .map(packageName)
                .filter((name) => !builtinModules.includes(name) && !declared.has(name))
                .map((name) => `${file}: ${name}`),
        )

        expect(undeclared).toEqual([])
    })
})
