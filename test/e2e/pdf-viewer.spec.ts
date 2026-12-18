import { expect, type Page } from "@playwright/test"
import { readFileSync } from "fs"
import { test } from "./strictStyles"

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

const isWorkerFile = (url: URL) => url.pathname.includes("pdf.worker") && !url.searchParams.has("url")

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

    test("at 375 the drawer draws the page at full width under a toolbar without zoom or paging", async ({ page }) => {
        await openEditor(page, 375)
        await page.getByRole("textbox", { name: "Name" }).fill("Ada Lovelace")
        await page.getByRole("button", { name: "Preview", exact: true }).click()

        const drawer = page.getByRole("dialog", { name: "Resume preview" })
        const toolbar = drawer.getByRole("toolbar", { name: "Preview controls" })
        await expect(toolbar).toContainText("1 / 1", { timeout: 15_000 })
        await expect.poll(() => drawnCanvasCount(page), { timeout: 15_000 }).toBe(1)
        await expect(toolbar.getByRole("button", { name: /^Zoom/ })).toHaveCount(0)
        await expect(toolbar.getByRole("button", { name: "Previous page" })).toHaveCount(0)
        await expect(toolbar.getByRole("button", { name: "Next page" })).toHaveCount(0)
        await expect(toolbar.getByRole("link", { name: "Download PDF" })).toBeVisible()
        await expect(toolbar.getByRole("link", { name: "Open PDF in a new tab" })).toBeVisible()
        await expect(drawer.getByRole("button", { name: "Close preview" })).toHaveCount(1)
        expect((await drawer.boundingBox())?.width).toBe(375)

        const pages = drawer.getByRole("region", { name: "Resume pages" })
        const areaWidth = await pages.evaluate((area) => {
            const style = getComputedStyle(area)
            return area.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
        })
        expect((await drawer.getByRole("article", { name: "Page 1" }).boundingBox())?.width).toBeCloseTo(areaWidth, 0)
        expect(await cspViolations(page)).toEqual([])
    })

    test("at 768 the drawer draws the page with zoom and paging in the toolbar", async ({ page }) => {
        await openEditor(page, 768)
        await page.getByRole("textbox", { name: "Name" }).fill("Ada Lovelace")
        await page.getByRole("button", { name: "Preview", exact: true }).click()

        const drawer = page.getByRole("dialog", { name: "Resume preview" })
        const toolbar = drawer.getByRole("toolbar", { name: "Preview controls" })
        await expect(toolbar).toContainText("1 / 1", { timeout: 15_000 })
        await expect.poll(() => drawnCanvasCount(page), { timeout: 15_000 }).toBe(1)
        await expect(toolbar.getByRole("button", { name: "Zoom: Fit page" })).toBeVisible()
        await expect(toolbar.getByRole("button", { name: "Previous page" })).toBeDisabled()
        await expect(toolbar.getByRole("button", { name: "Next page" })).toBeDisabled()
        await expect(toolbar.getByRole("link", { name: "Download PDF" })).toBeVisible()
        await expect(drawer.getByRole("button", { name: "Close preview" })).toHaveCount(1)
    })

    test("at 375 a viewer whose worker cannot load falls back to Generate PDF, then opens and downloads the PDF", async ({
        page,
    }) => {
        await page.route(isWorkerFile, (route) => route.abort())
        await openEditor(page, 375)
        await page.getByRole("textbox", { name: "Name" }).fill("Ada Lovelace")
        await page.getByRole("button", { name: "Preview", exact: true }).click()

        const drawer = page.getByRole("dialog", { name: "Resume preview" })
        await expect(drawer.getByRole("heading", { name: "Preview not available here" })).toBeVisible({
            timeout: 15_000,
        })
        const toolbar = drawer.getByRole("toolbar", { name: "Preview controls" })
        await expect(toolbar).toContainText("PDF preview")
        await expect(toolbar.getByRole("link")).toHaveCount(0)

        await drawer.getByRole("button", { name: "Generate PDF" }).click()
        await expect(drawer.getByRole("status")).toContainText("PDF ready", { timeout: 15_000 })
        const open = drawer.getByRole("link", { name: "Open in a new tab" })
        await expect(open).toHaveAttribute("target", "_blank")
        await expect(open).toHaveAttribute("href", /^blob:/)

        const downloadPromise = page.waitForEvent("download")
        await drawer.getByRole("link", { name: "Download PDF" }).click()
        const download = await downloadPromise
        expect(download.suggestedFilename()).toBe("resume.pdf")
        expect(readFileSync(await download.path(), "latin1").startsWith("%PDF-")).toBe(true)
    })

    test("at 1440 a viewer whose worker cannot load falls back, and an edit after Generate PDF asks to generate again", async ({
        page,
    }) => {
        await page.route(isWorkerFile, (route) => route.abort())
        await openEditor(page, 1440)
        await page.getByRole("textbox", { name: "Name" }).fill("Ada Lovelace")

        const panel = page.getByTestId("editor-preview-panel")
        const generate = panel.getByRole("button", { name: "Generate PDF" })
        await generate.click({ timeout: 15_000 })
        await expect(panel.getByRole("status")).toContainText("PDF ready", { timeout: 15_000 })

        await page.getByRole("textbox", { name: "Name" }).fill("Ada King")
        await expect(generate).toBeVisible()
        await expect(panel.getByRole("link", { name: "Download PDF" })).toHaveCount(0)
    })
})
