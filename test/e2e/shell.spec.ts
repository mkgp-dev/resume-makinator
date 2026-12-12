import { expect, test } from "@playwright/test"
import { fileURLToPath } from "url"
import path from "path"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const profilePicturePath = path.join(__dirname, "..", "fixtures", "profile-transparent.png")

test.describe("resume editor", () => {
    test("desktop navigation uses a floating grouped rail and keeps the preview visible", async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 900 })
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        const nav = page.getByTestId("editor-sidebar-desktop")
        await expect(nav).toBeVisible()
        await expect(page.getByTestId("editor-sidebar-main-group")).toContainText("About You")
        await expect(page.getByTestId("editor-sidebar-secondary-group")).toContainText("Template Settings")
        await expect(page.getByTestId("editor-sidebar-secondary-group")).toContainText("Transfer Data")
        await expect(page.getByTestId("editor-preview-panel")).toBeVisible()
        await expect(page.getByText("Resume editor")).toHaveCount(0)

        const navBox = await nav.boundingBox()
        const previewBox = await page.getByTestId("editor-preview-panel").boundingBox()
        const previewFrameBox = await page.locator('iframe[title="Resume Preview"]').boundingBox()

        if (!navBox || !previewBox || !previewFrameBox) {
            throw new Error("Desktop navigation or preview panel did not render.")
        }

        expect(previewBox.x).toBeGreaterThan(navBox.x + navBox.width)
        expect(previewFrameBox.height).toBeGreaterThanOrEqual(previewBox.height - 24)
    })

    test("on a phone, react-pdf and the Buffer polyfill load only when the preview is generated", async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 })
        const pdfRequests: string[] = []
        page.on("request", (request) => {
            if (/react-pdf|\/buffer[.-]/.test(request.url())) pdfRequests.push(request.url())
        })

        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()
        await page.getByRole("textbox", { name: "Name" }).fill("Ada Lovelace")
        await page.getByLabel("Profile picture", { exact: true }).setInputFiles(profilePicturePath)
        await expect(page.getByText("You have uploaded your profile picture")).toBeVisible()
        const generate = page.getByRole("button", { name: "Generate preview" })
        await expect(generate).toBeVisible()
        expect(pdfRequests).toEqual([])

        await generate.click()
        await expect(page.getByRole("button", { name: "Open preview" })).toBeVisible({ timeout: 15_000 })
        expect(pdfRequests.some((url) => url.includes("react-pdf"))).toBe(true)
        expect(pdfRequests.some((url) => /\/buffer[.-]/.test(url))).toBe(true)

        const src = (await page.locator('iframe[title="Resume Preview"]').getAttribute("src")) ?? ""
        expect(src).toMatch(/^blob:/)
        const pdfText = await page.evaluate(async (url) => {
            const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer())
            return Array.from(bytes, (byte) => String.fromCharCode(byte)).join("")
        }, src.split("#")[0])
        expect(pdfText).toMatch(/\/Subtype \/Image/)
    })

    test("mobile navigation stays usable without hover and education exposes a full-width add action", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 390, height: 844 })
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("button", { name: "Open navigation" }).click()
        await expect(page.getByTestId("editor-sidebar-mobile")).toBeVisible()
        await page.getByRole("button", { name: "Education" }).click()

        const addButton = page.getByRole("button", { name: "Add an item" })
        await expect(addButton).toBeVisible()

        const addButtonBox = await addButton.boundingBox()
        const educationSectionBox = await page.getByTestId("editor-section-education").boundingBox()

        if (!addButtonBox || !educationSectionBox) {
            throw new Error("Education section did not render on mobile.")
        }

        expect(addButtonBox.width).toBeGreaterThanOrEqual(educationSectionBox.width - 24)

        await addButton.click()
        await expect(page.getByRole("textbox", { name: "Degree" })).toBeVisible()
    })

    test("desktop editor fade appears as soon as repeated-entry content starts overflowing", async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 900 })
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("button", { name: "Personal Projects" }).click()

        const addButton = page.getByRole("button", { name: "Add an item" })
        for (let index = 0; index < 4; index += 1) {
            await addButton.click()
        }

        const bottomFade = page.locator(".editor-scroll-fade-bottom")

        await expect
            .poll(async () => {
                return bottomFade.evaluate((element) => getComputedStyle(element).opacity)
            })
            .toBe("1")
    })

    test("editor shows no chat assistant and no API key field", async ({ page }) => {
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("button", { name: "Template Settings" }).click()
        await expect(page.getByRole("checkbox", { name: "Enable profile picture" })).toBeVisible()

        await expect(page.getByTestId("chat-assistant-trigger")).toHaveCount(0)
        await expect(page.getByRole("textbox", { name: "Pollinations API key" })).toHaveCount(0)
    })
})
