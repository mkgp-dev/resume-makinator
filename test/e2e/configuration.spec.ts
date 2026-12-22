import { expect } from "@playwright/test"
import { fileURLToPath } from "url"
import path from "path"
import { expectSaved } from "./savedResume"
import { test } from "./strictStyles"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const classicImportPath = path.join(__dirname, "..", "fixtures", "resume-import-classic.json")
const modernImportPath = path.join(__dirname, "..", "fixtures", "resume-import-modern.json")
const modernAltImportPath = path.join(__dirname, "..", "fixtures", "resume-import-modern-alt.json")

test.describe("resume editor", () => {
    test("template checkboxes stay framed while repeated-entry present toggles remain borderless", async ({ page }) => {
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("button", { name: "Template Settings" }).click()
        const templateCheckboxFrame = page.getByRole("checkbox", { name: "Enable profile picture" })

        await expect(templateCheckboxFrame).toBeVisible()
        expect(await templateCheckboxFrame.evaluate((element) => getComputedStyle(element).borderTopWidth)).toBe("1px")

        await page.getByRole("button", { name: "Education", exact: true }).click()
        await page.getByRole("button", { name: "Add education" }).click()

        const presentCheckboxFrame = page.getByRole("checkbox", { name: "Present" }).locator("..")

        await expect(presentCheckboxFrame).toBeVisible()
        expect(await presentCheckboxFrame.evaluate((element) => getComputedStyle(element).borderTopWidth)).toBe("0px")
    })

    test("classic template is selectable, exposes parity controls, and persists after reload", async ({ page }) => {
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("button", { name: "Template Settings" }).click()

        const themeSelect = page.getByLabel("Select your theme")
        await themeSelect.selectOption({ label: "Classic" })

        await expect(themeSelect).toHaveValue("classic")
        await expect(page.getByRole("checkbox", { name: "Enable profile picture" })).toBeVisible()
        await expect(page.getByRole("checkbox", { name: "Inline information" })).toBeVisible()
        await expect(page.getByRole("textbox", { name: "Profile picture size" })).toBeVisible()
        await expect(page.getByRole("group", { name: "Modify components" })).toBeVisible()

        await expectSaved(page, { configuration: { template: "classic" } })
        await page.reload()
        await page.getByRole("button", { name: "Template Settings" }).click()

        await expect(themeSelect).toHaveValue("classic")
        await expect(page.getByRole("group", { name: "Modify components" })).toBeVisible()
    })

    test("whitepaper template and page settings are selectable and persist after reload", async ({ page }) => {
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("button", { name: "Template Settings" }).click()

        const themeSelect = page.getByLabel("Select your theme")
        await themeSelect.selectOption({ label: "Classic" })
        await themeSelect.selectOption({ label: "Simple Whitepaper" })

        await expect(themeSelect).toHaveValue("whitepaper")
        await expect(page.getByRole("checkbox", { name: "Enable bullets" })).toBeVisible()
        await expect(page.getByLabel("Accent color")).toHaveCount(0)
        await expect(page.getByLabel("Banner color")).toHaveCount(0)
        await expect(page.getByRole("textbox", { name: "Profile picture size" })).toBeDisabled()

        await page.getByRole("checkbox", { name: "Enable profile picture" }).click()
        await page.getByRole("checkbox", { name: "Inline information" }).click()
        await page.getByRole("textbox", { name: "Component spacing" }).fill("16")
        await page.getByRole("textbox", { name: "Profile picture size" }).fill("120")
        await page.getByLabel("Paper size").selectOption({ label: "Letter" })
        await page.getByLabel("Font style").selectOption({ label: "Montserrat" })
        await page.getByRole("spinbutton", { name: "Font size" }).fill("13")

        await expectSaved(page, {
            configuration: { template: "whitepaper", pageSize: "LETTER", fontStyle: "Montserrat", fontSize: 13 },
            template: {
                whitepaper: { enablePicture: true, inlineInformation: false, blockSpace: 16, pictureSize: 120 },
            },
        })
        await page.reload()
        await page.getByRole("button", { name: "Template Settings" }).click()

        await expect(themeSelect).toHaveValue("whitepaper")
        await expect(page.getByRole("checkbox", { name: "Enable profile picture" })).toBeChecked()
        await expect(page.getByRole("checkbox", { name: "Inline information" })).not.toBeChecked()
        await expect(page.getByRole("textbox", { name: "Component spacing" })).toHaveValue("16")
        await expect(page.getByRole("textbox", { name: "Profile picture size" })).toHaveValue("120")
        await expect(page.getByLabel("Paper size")).toHaveValue("LETTER")
        await expect(page.getByLabel("Font style")).toHaveValue("Montserrat")
        await expect(page.getByRole("spinbutton", { name: "Font size" })).toHaveValue("13")
    })

    test("classic import remains selected and exposes template controls", async ({ page }) => {
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("button", { name: "Transfer Data" }).click()
        await page.locator('input[type="file"]').setInputFiles(classicImportPath)
        await page.getByRole("button", { name: "About You" }).click()
        await expect(page.getByRole("textbox", { name: "Name" })).toHaveValue("Katherine Johnson")

        await page.getByRole("button", { name: "Template Settings" }).click()

        await expect(page.getByLabel("Select your theme")).toHaveValue("classic")
        await expect(page.getByRole("checkbox", { name: "Enable profile picture" })).toBeVisible()
        await expect(page.getByRole("checkbox", { name: "Inline information" })).toBeVisible()
        await expect(page.getByRole("group", { name: "Modify components" })).toBeVisible()
    })

    test("modern template is selectable, exposes accent color and layout organizer, and persists after reload", async ({
        page,
    }) => {
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("button", { name: "Template Settings" }).click()

        await page.getByLabel("Select your theme").selectOption({ label: "Modern" })

        const bulletsToggle = page.getByRole("checkbox", { name: "Enable bullets" })

        await expect(page.getByLabel("Accent color")).toBeVisible()
        await expect(bulletsToggle).toBeVisible()
        await expect(page.getByRole("group", { name: "Section layout" })).toBeVisible()
        await expect(page.getByTestId("modern-sidebar-sections")).toBeVisible()
        await expect(page.getByTestId("modern-main-sections")).toBeVisible()

        await bulletsToggle.click()
        await expect(bulletsToggle).toBeChecked()

        await expectSaved(page, { configuration: { template: "modern" }, template: { modern: { bulletText: true } } })
        await page.reload()
        await page.getByRole("button", { name: "Template Settings" }).click()

        await expect(page.getByLabel("Accent color")).toBeVisible()
        await expect(page.getByRole("checkbox", { name: "Enable bullets" })).toBeChecked()
        await expect(page.getByRole("group", { name: "Section layout" })).toBeVisible()
    })

    test("modern import remains selected and preserves modern controls", async ({ page }) => {
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("button", { name: "Transfer Data" }).click()
        await page.locator('input[type="file"]').setInputFiles(modernImportPath)
        await page.getByRole("button", { name: "About You" }).click()
        await expect(page.getByRole("textbox", { name: "Name" })).toHaveValue("Dorothy Vaughan")

        await page.getByRole("button", { name: "Template Settings" }).click()

        await expect(page.getByLabel("Select your theme")).toHaveValue("modern")
        await expect(page.getByLabel("Accent color")).toHaveValue("#1f4b99")
        await expect(page.getByRole("checkbox", { name: "Enable bullets" })).toBeChecked()
        await expect(page.getByTestId("modern-sidebar-sections")).toContainText("Achievements")
        await expect(page.getByTestId("modern-main-sections")).toContainText("Experience")
    })

    test("the accent color comes from a swatch, a typed code or the mixer, and an incomplete code is not kept", async ({
        page,
    }) => {
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()
        await page.getByRole("button", { name: "Template Settings" }).click()
        await page.getByLabel("Select your theme").selectOption({ label: "Modern" })
        const code = page.getByLabel("Accent color")

        await page.getByRole("button", { name: "Teal" }).click()
        await expect(code).toHaveValue("#0f766e")
        await expect(page.getByRole("button", { name: "Teal" })).toHaveAttribute("aria-pressed", "true")

        await code.fill("#12")
        await code.blur()
        await expect(code).toHaveValue("#0f766e")
        await expectSaved(page, { template: { modern: { accentColor: "#0f766e" } } })

        await page.getByRole("button", { name: "Mix your own" }).click()
        await code.fill("9F1239")
        await expectSaved(page, { template: { modern: { accentColor: "#9f1239" } } })

        await page.getByRole("slider", { name: "Hue" }).click()
        await expect(code).toHaveValue(/^#[0-9a-f]{6}$/)
        const mixed = await code.inputValue()
        expect(mixed).not.toBe("#9f1239")
        await expectSaved(page, { template: { modern: { accentColor: mixed } } })
    })

    test("modern section organizer moves a section from sidebar to main and persists after reload", async ({
        page,
    }) => {
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("button", { name: "Template Settings" }).click()
        await page.getByLabel("Select your theme").selectOption({ label: "Modern" })

        await page.getByTestId("modern-move-achievements").click()

        await expect(page.getByTestId("modern-sidebar-sections")).not.toContainText("Achievements")
        await expect(page.getByTestId("modern-main-sections")).toContainText("Achievements")

        await expectSaved(page, { template: { modern: { mainSections: expect.arrayContaining(["achievements"]) } } })
        await page.reload()
        await page.getByRole("button", { name: "Template Settings" }).click()

        await expect(page.getByTestId("modern-main-sections")).toContainText("Achievements")
    })

    test("modern configuration remains usable on narrower desktop widths", async ({ page }) => {
        await page.setViewportSize({ width: 1100, height: 768 })
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("button", { name: "Template Settings" }).click()
        await page.getByLabel("Select your theme").selectOption({ label: "Modern" })

        await expect(page.getByLabel("Accent color")).toBeVisible()
        await expect(page.getByTestId("modern-move-achievements")).toBeVisible()

        const sidebarBox = await page.getByTestId("modern-sidebar-sections").boundingBox()
        const mainBox = await page.getByTestId("modern-main-sections").boundingBox()

        if (!sidebarBox || !mainBox) {
            throw new Error("Modern section layout did not render its containers.")
        }

        expect(mainBox.y).toBeGreaterThan(sidebarBox.y + sidebarBox.height - 1)
    })

    test("modern alt template is selectable, exposes banner color and linear section ordering, and persists after reload", async ({
        page,
    }) => {
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("button", { name: "Template Settings" }).click()
        await page.getByLabel("Select your theme").selectOption({ label: "Modern Alt" })

        await expect(page.getByLabel("Banner color")).toBeVisible()
        await expect(page.getByRole("checkbox", { name: "Enable bullets" })).toBeVisible()
        await expect(page.getByRole("group", { name: "Modify components" })).toBeVisible()
        await expect(page.getByRole("group", { name: "Section layout" })).toHaveCount(0)

        await expectSaved(page, { configuration: { template: "modern-alt" } })
        await page.reload()
        await page.getByRole("button", { name: "Template Settings" }).click()

        await expect(page.getByLabel("Banner color")).toBeVisible()
        await expect(page.getByRole("group", { name: "Modify components" })).toBeVisible()
    })

    test("modern alt import remains selected and normalizes invalid banner color", async ({ page }) => {
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("button", { name: "Transfer Data" }).click()
        await page.locator('input[type="file"]').setInputFiles(modernAltImportPath)
        await page.getByRole("button", { name: "About You" }).click()
        await expect(page.getByRole("textbox", { name: "Name" })).toHaveValue("Harold Finch")

        await page.getByRole("button", { name: "Template Settings" }).click()

        await expect(page.getByLabel("Select your theme")).toHaveValue("modern-alt")
        await expect(page.getByLabel("Banner color")).toHaveValue("#475569")
        await expect(page.getByRole("group", { name: "Modify components" })).toBeVisible()
    })

    test("modern alt configuration remains usable on narrower desktop widths", async ({ page }) => {
        await page.setViewportSize({ width: 1100, height: 768 })
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("button", { name: "Template Settings" }).click()
        await page.getByLabel("Select your theme").selectOption({ label: "Modern Alt" })

        const spacingBox = await page.getByRole("textbox", { name: "Component spacing" }).boundingBox()
        const bannerColorBox = await page.getByLabel("Banner color").boundingBox()

        if (!spacingBox || !bannerColorBox) {
            throw new Error("Modern Alt template controls did not render.")
        }

        expect(bannerColorBox.y).toBeGreaterThan(spacingBox.y + spacingBox.height - 1)
        await expect(page.getByRole("group", { name: "Modify components" })).toBeVisible()
    })
})
