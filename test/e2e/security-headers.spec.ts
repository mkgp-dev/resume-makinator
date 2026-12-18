import { expect } from "@playwright/test"
import { readFileSync } from "fs"
import { fileURLToPath } from "url"
import path from "path"
import { test } from "./strictStyles"

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const headersPath = path.join(__dirname, "..", "..", "public", "_headers")
const transparentPngPath = path.join(__dirname, "..", "fixtures", "profile-transparent.png")

const readSiteHeaders = () => {
    const headers = new Map<string, string>()
    let inSiteBlock = false
    for (const line of readFileSync(headersPath, "utf8").split("\n")) {
        if (!line.trim() || line.trim().startsWith("#")) continue
        if (!/^\s/.test(line)) {
            inSiteBlock = line.trim() === "/*"
            continue
        }
        if (!inSiteBlock) continue
        const separator = line.indexOf(":")
        headers.set(line.slice(0, separator).trim().toLowerCase(), line.slice(separator + 1).trim())
    }
    return headers
}

const parsePolicy = (policy: string) =>
    new Map(
        policy
            .split(";")
            .map((directive) => directive.trim().split(/\s+/))
            .filter(([name]) => name)
            .map(([name, ...sources]) => [name, sources.join(" ")] as const),
    )

test.describe("security headers", () => {
    test("public/_headers sends the meta tag's policy plus frame-ancestors and the other headers", async ({ page }) => {
        test.skip(process.env.E2E_BUILD !== "1", "vite dev widens style-src for the styles it injects")
        await page.goto("/")
        const metaPolicy = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute("content")
        const headers = readSiteHeaders()

        const meta = parsePolicy(metaPolicy ?? "")
        const header = parsePolicy(headers.get("content-security-policy") ?? "")

        expect(meta.get("connect-src")).toBe("'self' blob: data: https://cloudflareinsights.com")
        expect(meta.get("style-src")).toBe("'self'")
        expect(header.get("frame-ancestors")).toBe("'none'")
        header.delete("frame-ancestors")
        expect(Object.fromEntries(header)).toEqual(Object.fromEntries(meta))

        expect(headers.get("strict-transport-security")).toMatch(/max-age=\d+/)
        expect(headers.get("x-content-type-options")).toBe("nosniff")
        expect(headers.get("referrer-policy")).toBeTruthy()
        expect(headers.get("permissions-policy")).toBeTruthy()
    })

    test("a transparent PNG profile picture renders in the preview without CSP violations", async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 900 })
        await page.addInitScript(() => {
            const violations: string[] = []
            Object.assign(window, { __cspViolations: violations })
            document.addEventListener("securitypolicyviolation", (event) => {
                violations.push(`${event.effectiveDirective} ${event.blockedURI}`)
            })
        })

        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()
        await page.getByRole("textbox", { name: "Name" }).fill("Ada Lovelace")
        const fileChooser = page.waitForEvent("filechooser")
        await page.getByLabel("Profile picture", { exact: true }).click()
        await (await fileChooser).setFiles(transparentPngPath)
        await expect(page.getByText("You have uploaded your profile picture")).toBeVisible()

        const download = page.getByRole("link", { name: "Download PDF" })
        await expect
            .poll(
                async () => {
                    if (!(await download.isVisible())) return ""
                    const downloadPromise = page.waitForEvent("download")
                    await download.click()
                    return readFileSync(await (await downloadPromise).path(), "latin1")
                },
                { timeout: 15_000 },
            )
            .toMatch(/\/Subtype \/Image[\s\S]*\/SMask|\/SMask[\s\S]*\/Subtype \/Image/)

        expect(await page.evaluate(() => (window as unknown as { __cspViolations: string[] }).__cspViolations)).toEqual(
            [],
        )
    })
})
