import { expect } from "@playwright/test"
import { fileURLToPath } from "url"
import path from "path"
import { readFileSync } from "fs"
import { test } from "./strictStyles"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const validImportPath = path.join(__dirname, "..", "fixtures", "resume-import-valid.json")
const modernAltImportPath = path.join(__dirname, "..", "fixtures", "resume-import-modern-alt.json")

test.describe("resume editor", () => {
    test("data import rejects invalid json and accepts a valid exported shape", async ({ page }) => {
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("button", { name: "Transfer Data" }).click()
        const fileInput = page.locator('input[type="file"]')

        await fileInput.setInputFiles({
            name: "invalid.json",
            mimeType: "application/json",
            buffer: Buffer.from(JSON.stringify({ invalid: true })),
        })

        await expect(
            page.getByRole("alert").filter({ hasText: "The selected file does not match the required format" }),
        ).toBeVisible()

        await fileInput.setInputFiles(validImportPath)
        await page.getByRole("button", { name: "About You" }).click()
        await expect(page.getByRole("textbox", { name: "Name" })).toHaveValue("Grace Hopper")
        await expect(page.getByRole("textbox", { name: "Position (Optional)" })).toHaveValue("Computer Scientist")
    })

    test("data import names the settings it replaced with defaults", async ({ page }) => {
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()
        await page.getByRole("button", { name: "Transfer Data" }).click()

        const { activePage: _activePage, ...data } = JSON.parse(readFileSync(modernAltImportPath, "utf8"))
        data.configuration.fontStyle = "Comic Sans"
        data.configuration.pageSize = "A3"
        await page.locator('input[type="file"]').setInputFiles({
            name: "replaced.json",
            mimeType: "application/json",
            buffer: Buffer.from(JSON.stringify(data)),
        })

        const alert = page.getByRole("alert").filter({ hasText: /import/i })
        await expect(alert).toContainText(/font style/i)
        await expect(alert).toContainText(/paper size/i)
    })

    test("downloaded app data can be imported back into a newly created resume", async ({ page }, testInfo) => {
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("button", { name: "Transfer Data" }).click()

        const downloadPromise = page.waitForEvent("download", (download) =>
            download.suggestedFilename().endsWith(".json"),
        )
        await page.getByRole("button", { name: "Download your data" }).click()

        const download = await downloadPromise
        const exportedPath = testInfo.outputPath("resume-roundtrip.json")
        await download.saveAs(exportedPath)

        await page.locator('input[type="file"]').setInputFiles(exportedPath)

        await expect(page.getByRole("alert").filter({ hasText: "Data import completed without issues" })).toBeVisible()
        await expect(
            page.getByRole("alert").filter({ hasText: "The selected file does not match the required format" }),
        ).toHaveCount(0)
    })

    test("downloaded app data restores a non-default template after reset and re-import", async ({
        page,
    }, testInfo) => {
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("button", { name: "Template Settings" }).click()
        await page.getByLabel("Select your theme").selectOption({ label: "Modern" })
        await page.getByRole("checkbox", { name: "Enable bullets" }).click()
        await expect(page.getByRole("checkbox", { name: "Enable bullets" })).toBeChecked()

        await page.getByRole("button", { name: "Transfer Data" }).click()

        const downloadPromise = page.waitForEvent("download", (download) =>
            download.suggestedFilename().endsWith(".json"),
        )
        await page.getByRole("button", { name: "Download your data" }).click()

        const download = await downloadPromise
        const exportedPath = testInfo.outputPath("resume-modern-roundtrip.json")
        await download.saveAs(exportedPath)

        await page.getByRole("button", { name: "Reset" }).click()
        await page.getByRole("button", { name: "Reset" }).nth(1).click()

        await page.getByRole("button", { name: "Template Settings" }).click()
        await expect(page.getByLabel("Select your theme")).toHaveValue("whitepaper")

        await page.getByRole("button", { name: "Transfer Data" }).click()
        await page.locator('input[type="file"]').setInputFiles(exportedPath)

        await expect(page.getByRole("alert").filter({ hasText: "Data import completed without issues" })).toBeVisible()

        await page.getByRole("button", { name: "Template Settings" }).click()
        await expect(page.getByLabel("Select your theme")).toHaveValue("modern")
        await expect(page.getByRole("checkbox", { name: "Enable bullets" })).toBeChecked()
    })

    test("reset dialog closes cleanly from cancel and backdrop", async ({ page }) => {
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("button", { name: "Transfer Data" }).click()
        await page.getByRole("button", { name: "Reset" }).click()

        const dialog = page.getByRole("dialog")
        await expect(dialog).toBeVisible()
        await page.getByRole("button", { name: "Cancel" }).click()
        await expect(dialog).toBeHidden()

        await page.getByRole("button", { name: "Reset" }).click()
        await expect(dialog).toBeVisible()
        await page.mouse.click(10, 10)
        await expect(dialog).toBeHidden()
    })

    test("closing the reset dialog keeps the saved resume", async ({ page }) => {
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()
        await page.getByRole("textbox", { name: "Name" }).fill("Ada Lovelace")

        await page.getByRole("button", { name: "Transfer Data" }).click()
        const dialog = page.getByRole("dialog")
        await page.getByRole("button", { name: "Reset" }).click()
        await expect(dialog).toBeVisible()
        await page.getByRole("button", { name: "Cancel" }).click()
        await expect(dialog).toBeHidden()
        await page.getByRole("button", { name: "Reset" }).click()
        await expect(dialog).toBeVisible()
        await page.mouse.click(10, 10)
        await expect(dialog).toBeHidden()
        await page.getByRole("button", { name: "Reset" }).click()
        await expect(dialog).toBeVisible()
        await page.keyboard.press("Escape")
        await expect(dialog).toBeHidden()

        await page.getByRole("button", { name: "About You" }).click()
        await expect(page.getByRole("textbox", { name: "Name" })).toHaveValue("Ada Lovelace")
    })

    test("replace-data dialog keeps the current resume on cancel, backdrop and escape, and imports on proceed", async ({
        page,
    }) => {
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()
        await page.getByRole("textbox", { name: "Name" }).fill("Ada Lovelace")

        await page.getByRole("button", { name: "Transfer Data" }).click()
        const fileInput = page.locator('input[type="file"]')
        const dialog = page.getByRole("dialog", { name: "Replace current resume data?" })

        await fileInput.setInputFiles(validImportPath)
        await expect(dialog).toBeVisible()
        await page.getByRole("button", { name: "Cancel" }).click()
        await expect(dialog).toBeHidden()

        await fileInput.setInputFiles(validImportPath)
        await expect(dialog).toBeVisible()
        await page.mouse.click(10, 10)
        await expect(dialog).toBeHidden()

        await fileInput.setInputFiles(validImportPath)
        await expect(dialog).toBeVisible()
        await page.keyboard.press("Escape")
        await expect(dialog).toBeHidden()

        await page.getByRole("button", { name: "About You" }).click()
        await expect(page.getByRole("textbox", { name: "Name" })).toHaveValue("Ada Lovelace")

        await page.getByRole("button", { name: "Transfer Data" }).click()
        await fileInput.setInputFiles(validImportPath)
        await page.getByRole("button", { name: "Proceed with import" }).click()
        await expect(dialog).toBeHidden()
        await expect(page.getByRole("alert").filter({ hasText: "Data import completed without issues" })).toBeVisible()

        await page.getByRole("button", { name: "About You" }).click()
        await expect(page.getByRole("textbox", { name: "Name" })).toHaveValue("Grace Hopper")
    })

    test("the import field spaces its text from Browse like the text in other fields", async ({ page }) => {
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()
        const fieldPadding = await page
            .getByRole("textbox", { name: "Name" })
            .evaluate((input) => parseFloat(getComputedStyle(input).paddingLeft))

        await page.getByRole("button", { name: "Transfer Data" }).click()
        const browse = await page.getByText("Browse", { exact: true }).boundingBox()
        const text = await page.getByText("No file selected").boundingBox()

        expect(fieldPadding).toBeGreaterThan(0)
        expect(text!.x - (browse!.x + browse!.width)).toBeCloseTo(fieldPadding, 0)
    })

    test("the Reset button is the design's danger red with text at 4.5:1 or more", async ({ page }) => {
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()
        await page.getByRole("button", { name: "Transfer Data" }).click()

        const { background, designDanger, ratio } = await page
            .getByRole("button", { name: "Reset" })
            .evaluate((button) => {
                const canvas = document.createElement("canvas")
                canvas.width = 1
                canvas.height = 1
                const context = canvas.getContext("2d", { willReadFrequently: true })
                if (!context) throw new Error("no 2d canvas")
                const toRgb = (color: string) => {
                    context.clearRect(0, 0, 1, 1)
                    context.fillStyle = color
                    context.fillRect(0, 0, 1, 1)
                    return Array.from(context.getImageData(0, 0, 1, 1).data.slice(0, 3))
                }
                const luminance = (rgb: number[]) => {
                    const [r, g, b] = rgb.map((channel) => {
                        const c = channel / 255
                        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
                    })
                    return 0.2126 * r + 0.7152 * g + 0.0722 * b
                }
                const style = getComputedStyle(button)
                const [light, dark] = [luminance(toRgb(style.color)), luminance(toRgb(style.backgroundColor))].sort(
                    (a, b) => b - a,
                )
                return {
                    background: toRgb(style.backgroundColor),
                    designDanger: toRgb("oklch(0.5 0.165 26)"),
                    ratio: (light + 0.05) / (dark + 0.05),
                }
            })

        expect(background).toEqual(designDanger)
        expect(ratio).toBeGreaterThanOrEqual(4.5)
    })
})
