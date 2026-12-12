import { expect, test } from "@playwright/test"
import { fileURLToPath } from "url"
import path from "path"
import { readFileSync } from "fs"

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
        await page.getByLabel("Select your theme").click()
        await page.getByText("Modern", { exact: true }).click()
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
        await expect(
            page
                .getByRole("group")
                .filter({
                    has: page.getByText("Select your theme", { exact: true }),
                })
                .first(),
        ).toContainText("Simple Whitepaper")

        await page.getByRole("button", { name: "Transfer Data" }).click()
        await page.locator('input[type="file"]').setInputFiles(exportedPath)

        await expect(page.getByRole("alert").filter({ hasText: "Data import completed without issues" })).toBeVisible()

        await page.getByRole("button", { name: "Template Settings" }).click()
        await expect(
            page
                .getByRole("group")
                .filter({
                    has: page.getByText("Select your theme", { exact: true }),
                })
                .first(),
        ).toContainText("Modern")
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
})
