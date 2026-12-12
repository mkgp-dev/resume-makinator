import { expect, test, type Page } from "@playwright/test"
import { readFileSync } from "fs"
import { fileURLToPath } from "url"
import path from "path"

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const profilePicturePath = path.join(__dirname, "..", "fixtures", "profile-transparent.png")
const { version } = JSON.parse(readFileSync(path.join(__dirname, "..", "..", "package.json"), "utf8"))

const openEditor = async (page: Page, width: number) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto("/")
    await page.getByRole("button", { name: "Get started" }).click()
    await page.getByRole("button", { name: "I understand" }).click()
    await expect(page.getByRole("heading", { level: 1, name: "About You" })).toBeVisible()
}

test.describe("resume editor", () => {
    test("at 1440 the 56px rail marks the active section with an accent bar and the preview sits beside the editor", async ({
        page,
    }) => {
        await openEditor(page, 1440)

        const rail = page.getByTestId("editor-sidebar-desktop")
        expect((await rail.boundingBox())?.width).toBe(56)
        await expect(page.getByTestId("editor-sidebar-main-group").getByRole("button")).toHaveCount(9)
        const secondary = page.getByTestId("editor-sidebar-secondary-group").getByRole("button")
        await expect(secondary).toHaveCount(2)
        await expect(secondary.first()).toHaveAccessibleName("Template Settings")
        await expect(secondary.last()).toHaveAccessibleName("Transfer Data")

        const active = rail.getByRole("button", { name: "About You" })
        const inactive = rail.getByRole("button", { name: "Education" })
        await expect(active).toHaveAttribute("aria-current", "page")
        await expect(active).toHaveCSS("border-left-width", "2px")
        await expect(active).toHaveCSS("border-left-color", "rgb(125, 211, 252)")
        await expect(inactive).toHaveCSS("border-left-color", "rgba(0, 0, 0, 0)")

        await inactive.click()
        await expect(inactive).toHaveCSS("border-left-color", "rgb(125, 211, 252)")
        await expect(active).toHaveCSS("border-left-color", "rgba(0, 0, 0, 0)")
        await expect(page.getByRole("heading", { level: 1 })).toHaveText("Education")

        const editor = page.getByRole("main")
        const preview = page.getByTestId("editor-preview-panel")
        await expect(preview).toBeVisible()
        await expect(page.getByRole("button", { name: "Preview", exact: true })).toHaveCount(0)
        const editorBox = await editor.boundingBox()
        const previewBox = await preview.boundingBox()
        const toolbarBox = await preview.getByRole("toolbar", { name: "Preview controls" }).boundingBox()
        const pagesBox = await preview.getByRole("region", { name: "Resume pages" }).boundingBox()
        if (!editorBox || !previewBox || !toolbarBox || !pagesBox)
            throw new Error("The editor or the preview did not render.")
        expect(editorBox.width).toBe(560)
        expect(previewBox.x).toBe(editorBox.x + editorBox.width)
        expect(previewBox.x + previewBox.width).toBe(1440)
        expect(toolbarBox.y).toBe(previewBox.y)
        expect(pagesBox.y + pagesBox.height).toBeCloseTo(previewBox.y + previewBox.height, 0)

        await expect(page.getByRole("contentinfo")).toContainText(`v${version}`)
    })

    test("each rail icon names its section in a tooltip on hover", async ({ page }) => {
        await openEditor(page, 1440)

        await page.getByTestId("editor-sidebar-desktop").getByRole("button", { name: "Work Experience" }).hover()
        await expect(page.getByRole("tooltip", { name: "Work Experience" })).toBeVisible()

        await page.mouse.move(800, 450)
        await page.getByTestId("editor-sidebar-desktop").getByRole("button", { name: "Education" }).focus()
        await page.keyboard.press("Tab")
        await expect(page.getByRole("tooltip", { name: "Skills" })).toBeVisible()
    })

    for (const width of [1024, 768]) {
        test(`at ${width} the preview opens in a right-hand drawer from the Preview button`, async ({ page }) => {
            await openEditor(page, width)

            await expect(page.getByTestId("editor-sidebar-desktop")).toBeVisible()
            await expect(page.getByRole("toolbar", { name: "Preview controls" })).toHaveCount(0)

            await page.getByRole("button", { name: "Preview", exact: true }).click()
            const drawer = page.getByRole("dialog", { name: "Resume preview" })
            await expect(drawer.getByRole("toolbar", { name: "Preview controls" })).toBeVisible()
            await expect
                .poll(async () => {
                    const box = await drawer.boundingBox()
                    return box && { right: box.x + box.width, width: box.width }
                })
                .toEqual({ right: width, width: 560 })

            await page.getByRole("button", { name: "Close preview" }).click()
            await expect(drawer).toHaveCount(0)
        })
    }

    test("on a phone, react-pdf and the Buffer polyfill load only when the preview is generated", async ({ page }) => {
        const pdfRequests: string[] = []
        const viewerRequests: string[] = []
        page.on("request", (request) => {
            if (/react-pdf|\/buffer[.-]/.test(request.url())) pdfRequests.push(request.url())
            if (/pdfjs-dist|pdf\.worker|\/assets\/pdf-/.test(request.url()) && !request.url().endsWith("?url"))
                viewerRequests.push(request.url())
        })

        await openEditor(page, 390)
        await page.getByRole("textbox", { name: "Name" }).fill("Ada Lovelace")
        const fileChooser = page.waitForEvent("filechooser")
        await page.getByLabel("Profile picture", { exact: true }).click()
        await (await fileChooser).setFiles(profilePicturePath)
        await expect(page.getByText("You have uploaded your profile picture")).toBeVisible()
        await page.getByRole("button", { name: "Preview", exact: true }).click()
        const generate = page.getByRole("button", { name: "Generate preview" })
        await expect(generate).toBeVisible()
        expect(pdfRequests).toEqual([])

        await generate.click()
        await expect(page.getByRole("button", { name: "Open preview" })).toBeVisible({ timeout: 15_000 })
        expect(pdfRequests.some((url) => url.includes("react-pdf"))).toBe(true)
        expect(pdfRequests.some((url) => /\/buffer[.-]/.test(url))).toBe(true)
        expect(viewerRequests).toEqual([])

        await page.evaluate(() => {
            const open = window.open.bind(window)
            window.open = (url, ...rest) => {
                Object.assign(window, { __openedUrl: String(url) })
                return open(url, ...rest)
            }
        })
        await page.getByRole("button", { name: "Open preview" }).click()
        const src = await page.evaluate(() => (window as unknown as { __openedUrl: string }).__openedUrl)
        expect(src).toMatch(/^blob:/)
        const pdfText = await page.evaluate(async (url) => {
            const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer())
            return Array.from(bytes, (byte) => String.fromCharCode(byte)).join("")
        }, src)
        expect(pdfText).toMatch(/\/Subtype \/Image/)
    })

    test("at 375 a top bar replaces the rail and its sections drawer navigates to a full-width education list", async ({
        page,
    }) => {
        await openEditor(page, 375)

        await expect(page.getByTestId("editor-sidebar-desktop")).toBeHidden()
        await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1)

        await page.getByRole("button", { name: "Open sections" }).click()
        const drawer = page.getByRole("dialog", { name: "Resume Makinator" })
        await expect(drawer.getByRole("button", { name: "About You" })).toHaveAttribute("aria-current", "page")
        await drawer.getByRole("button", { name: "Education" }).click()
        await expect(drawer).toHaveCount(0)
        await expect(page.getByRole("heading", { level: 1 })).toHaveText("Education")

        const addButton = page.getByRole("button", { name: "Add an item" })
        await expect(addButton).toBeVisible()
        const addButtonBox = await addButton.boundingBox()
        const educationSectionBox = await page.getByTestId("editor-section-education").boundingBox()
        if (!addButtonBox || !educationSectionBox) throw new Error("Education section did not render on mobile.")
        expect(addButtonBox.width).toBeGreaterThanOrEqual(educationSectionBox.width - 24)

        await addButton.click()
        await expect(page.getByRole("textbox", { name: "Degree" })).toBeVisible()
    })

    test("at 375 the sections drawer names every section, ends in a focusable disabled chat row and returns focus to the menu button", async ({
        page,
    }) => {
        await openEditor(page, 375)
        await expect(page.getByRole("button", { name: "Chat assistant" })).toHaveCount(0)

        const menu = page.getByRole("button", { name: "Open sections" })
        await menu.click()
        const drawer = page.getByRole("dialog", { name: "Resume Makinator" })
        await expect(drawer.getByRole("navigation", { name: "Sections" }).getByRole("button")).toHaveText([
            "About You",
            "Contact Info",
            "Education",
            "Skills",
            "Work Experience",
            "Personal Projects",
            "Certificates",
            "Achievements",
            "References",
            "Template Settings",
            "Transfer Data",
        ])
        const chat = drawer.getByRole("button", { name: "Chat assistant" })
        await expect(chat).toHaveAttribute("aria-disabled", "true")
        await expect(chat).toHaveAccessibleName("Chat assistant Disabled for now")
        await drawer.getByRole("button", { name: "Transfer Data" }).focus()
        await page.keyboard.press("Tab")
        await expect(chat).toBeFocused()

        await drawer.getByRole("button", { name: "Close sections" }).click()
        await expect(drawer).toHaveCount(0)
        await expect(menu).toBeFocused()

        await menu.click()
        await drawer.getByRole("button", { name: "Skills" }).click()
        await expect(drawer).toHaveCount(0)
        await expect(page.getByRole("heading", { level: 1 })).toHaveText("Skills")
        await expect(menu).toBeFocused()

        await page.getByRole("button", { name: "Preview", exact: true }).click()
        const preview = page.getByRole("dialog", { name: "Resume preview" })
        await expect(preview.getByRole("button", { name: "Generate preview" })).toBeVisible()
    })

    test("from 768 a disabled chat tab sits on the right edge and takes focus", async ({ page }) => {
        await openEditor(page, 768)

        const tab = page.getByRole("button", { name: "Chat assistant" })
        await expect(tab).toBeVisible()
        await expect(tab).toHaveAttribute("aria-disabled", "true")
        await expect(tab).toHaveAccessibleName("Chat assistant Disabled for now")
        const box = await tab.boundingBox()
        if (!box) throw new Error("The chat tab did not render.")
        expect(box.x + box.width).toBe(768)

        await tab.focus()
        await expect(tab).toBeFocused()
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
