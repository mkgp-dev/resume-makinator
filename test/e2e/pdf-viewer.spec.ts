import { expect, test, type Page } from "@playwright/test"
import { readFileSync } from "fs"

const LONG_SUMMARY = Array.from(
    { length: 60 },
    (_, index) =>
        `Line ${index + 1}: built and shipped booking, checkout and reporting tools for travel and retail teams.`,
).join("\n")

const A4_WIDTH_PX = (595.28 * 96) / 72

const openEditor = async (page: Page, width: number) => {
    await page.setViewportSize({ width, height: 900 })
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
}

const cspViolations = (page: Page) =>
    page.evaluate(() => (window as unknown as { __cspViolations: string[] }).__cspViolations)

const drawnCanvasCount = (page: Page) =>
    page
        .getByRole("region", { name: "Resume pages" })
        .locator("canvas")
        .evaluateAll(
            (canvases) => canvases.filter((canvas) => canvas instanceof HTMLCanvasElement && canvas.width > 0).length,
        )

test.describe("PDF viewer", () => {
    test("at 1440 a two-page resume pages, zooms and downloads with no CSP violation", async ({ page }) => {
        await openEditor(page, 1440)
        const panel = page.getByTestId("editor-preview-panel")
        await expect(panel.getByText("Nothing to preview yet")).toBeVisible()
        await expect(panel.getByRole("button", { name: "Download PDF" })).toBeDisabled()

        await page.getByRole("textbox", { name: "Name" }).fill("Ada Lovelace")
        await page.getByRole("textbox", { name: "Summary" }).fill(LONG_SUMMARY)

        const toolbar = panel.getByRole("toolbar", { name: "Preview controls" })
        await expect(toolbar).toContainText("1 / 2", { timeout: 15_000 })
        await expect(panel.getByRole("article")).toHaveCount(2)
        await expect.poll(() => drawnCanvasCount(page), { timeout: 15_000 }).toBe(2)

        const pages = panel.getByRole("region", { name: "Resume pages" })
        const previous = toolbar.getByRole("button", { name: "Previous page" })
        const next = toolbar.getByRole("button", { name: "Next page" })
        await expect(previous).toBeDisabled()
        await next.click()
        await expect(toolbar).toContainText("2 / 2")
        await expect(next).toBeDisabled()
        await expect(panel.getByRole("article", { name: "Page 2" })).toBeInViewport()
        expect(await pages.evaluate((area) => area.scrollTop)).toBeGreaterThan(0)
        await previous.click()
        await expect(toolbar).toContainText("1 / 2")
        expect(await pages.evaluate((area) => area.scrollTop)).toBe(0)

        await toolbar.getByRole("button", { name: "Zoom: Fit page" }).click()
        await page.getByRole("menuitem", { name: "100%" }).click()
        await expect(toolbar.getByRole("button", { name: "Zoom: 100%" })).toBeVisible()
        await expect
            .poll(async () => (await panel.getByRole("article", { name: "Page 1" }).boundingBox())?.width)
            .toBeCloseTo(A4_WIDTH_PX, 0)

        await toolbar.getByRole("button", { name: "Zoom: 100%" }).click()
        await page.getByRole("menuitem", { name: "Fit width" }).click()
        const areaWidth = await pages.evaluate((area) => {
            const style = getComputedStyle(area)
            return area.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
        })
        await expect
            .poll(async () => (await panel.getByRole("article", { name: "Page 1" }).boundingBox())?.width)
            .toBeCloseTo(areaWidth, 0)

        const downloadPromise = page.waitForEvent("download")
        await toolbar.getByRole("link", { name: "Download PDF" }).click()
        const download = await downloadPromise
        expect(download.suggestedFilename()).toBe("resume.pdf")
        const pdf = readFileSync(await download.path(), "latin1")
        expect(pdf.startsWith("%PDF-")).toBe(true)
        expect(pdf).toMatch(/\/Type \/Pages[\s\S]*?\/Count 2/)

        expect(await cspViolations(page)).toEqual([])
    })

    test("a viewer that cannot load shows the failed state, and Retry draws the page once the worker loads", async ({
        page,
    }) => {
        const isWorkerFile = (url: URL) => url.pathname.includes("pdf.worker") && !url.searchParams.has("url")
        await page.route(isWorkerFile, (route) => route.abort())
        await openEditor(page, 1440)
        await page.getByRole("textbox", { name: "Name" }).fill("Ada Lovelace")

        const panel = page.getByTestId("editor-preview-panel")
        await expect(panel.getByRole("alert")).toContainText("Preview failed", { timeout: 15_000 })
        await expect(panel.getByRole("button", { name: "Download PDF" })).toBeDisabled()

        await page.unroute(isWorkerFile)
        await panel.getByRole("button", { name: "Retry" }).click()
        await expect(panel.getByRole("toolbar", { name: "Preview controls" })).toContainText("1 / 1", {
            timeout: 15_000,
        })
        await expect.poll(() => drawnCanvasCount(page), { timeout: 15_000 }).toBe(1)
    })
})
