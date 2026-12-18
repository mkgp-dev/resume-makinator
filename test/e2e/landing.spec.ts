import { expect, type Page } from "@playwright/test"
import { expectSaved } from "./savedResume"
import { test } from "./strictStyles"

const VIEWPORTS = [
    { width: 375, height: 667 },
    { width: 768, height: 1024 },
    { width: 1024, height: 768 },
    { width: 1440, height: 900 },
]

const expectFitsViewport = async (page: Page, width: number, height: number) => {
    await expect(page.locator("body")).toHaveJSProperty("scrollWidth", width)
    for (const locator of [
        page.getByRole("heading", { level: 1 }),
        page.getByRole("button", { name: "Get started" }),
        page.getByRole("list"),
    ]) {
        const box = await locator.boundingBox()
        if (!box) throw new Error("A landing element did not render.")
        expect(box.x).toBeGreaterThanOrEqual(0)
        expect(box.x + box.width).toBeLessThanOrEqual(width)
        expect(box.y + box.height).toBeLessThanOrEqual(height)
    }
}

test.describe("landing page", () => {
    test("shows the headline, the pitch, Get started and three facts, with no chat promise", async ({ page }) => {
        await page.goto("/")

        await expect(page.getByRole("heading", { level: 1, name: "This is Resume Makinator" })).toBeVisible()
        await expect(
            page.getByText("A simple free resume builder with structured editing and a live preview."),
        ).toBeVisible()
        await expect(page.getByRole("button", { name: "Get started" })).toBeVisible()
        await expect(page.getByRole("listitem")).toHaveText(["No signup", "Live preview", "PDF export"])
        await expect(page.getByText(/chat|assistant|\bAI\b/i)).toHaveCount(0)
    })

    test("sets the headline in JetBrains Mono loaded with the page", async ({ page }) => {
        await page.goto("/")

        await expect(page.getByRole("heading", { level: 1 })).toHaveCSS("font-family", /JetBrains Mono/)
        expect(
            await page.evaluate(async () => {
                await document.fonts.ready
                return [...document.fonts].some(
                    (face) => face.family.includes("JetBrains Mono") && face.status === "loaded",
                )
            }),
        ).toBe(true)
    })

    test("styles the page only with CSS module classes", async ({ page }) => {
        await page.goto("/")

        const classes = await page
            .getByRole("main")
            .evaluate((main) => [main, ...main.querySelectorAll("*")].flatMap((element) => [...element.classList]))
        expect(classes.length).toBeGreaterThan(0)
        expect(classes.filter((name) => !name.startsWith("_"))).toEqual([])
    })

    for (const { width, height } of VIEWPORTS) {
        test(`fits a ${width}x${height} screen without scrolling`, async ({ page }) => {
            await page.setViewportSize({ width, height })
            await page.goto("/")
            await expect(page.getByRole("heading", { level: 1 })).toBeVisible()

            await expectFitsViewport(page, width, height)
        })
    }

    test("first-run onboarding acknowledges privacy and stays dismissed after reload", async ({ page }) => {
        await page.goto("/")

        await expect(page.getByRole("heading", { level: 1, name: /resume makinator/i })).toBeVisible()
        await page.getByRole("button", { name: "Get started" }).click()

        const privacyDialog = page.getByRole("dialog")
        await expect(privacyDialog).toBeVisible()
        await page.getByRole("button", { name: "I understand" }).click()
        await expect(page.getByRole("button", { name: "I understand" })).toHaveCount(0)

        await expectSaved(page, { hasAcknowledgedPrivacy: true })
        await page.reload()
        await expect(page.getByRole("button", { name: "I understand" })).toHaveCount(0, { timeout: 10000 })
    })
})
