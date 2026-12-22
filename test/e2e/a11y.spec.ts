import AxeBuilder from "@axe-core/playwright"
import { expect, type Page } from "@playwright/test"
import { fileURLToPath } from "url"
import path from "path"
import { loadUnreadableRecord } from "./savedResume"
import { test } from "./strictStyles"

const validImportPath = path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    "..",
    "fixtures",
    "resume-import-valid.json",
)

const EDITOR_TABS = [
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
]

const MAIN_VIOLATIONS: Record<string, Record<string, number>> = {}

const expectNoNewViolations = async (page: Page) => {
    const allowed = MAIN_VIOLATIONS[test.info().title] ?? {}
    await expect(page.locator("style:not([data-vite-dev-id])")).toHaveCount(0)
    await page.evaluate(() =>
        Promise.allSettled(
            document
                .getAnimations()
                .filter((animation) => animation.effect?.getComputedTiming().endTime !== Infinity)
                .map((animation) => animation.finished),
        ),
    )
    const { violations } = await new AxeBuilder({ page }).analyze()
    const overLimit = violations
        .filter(({ id, nodes }) => nodes.length > (allowed[id] ?? 0))
        .map(
            ({ id, nodes }) =>
                `${id}: ${nodes.length} > ${allowed[id] ?? 0} (${nodes.map((node) => node.target.join(" ")).join(", ")})`,
        )
    expect(overLimit).toEqual([])
}

const openEditor = async (page: Page) => {
    await page.goto("/")
    await page.getByRole("button", { name: "Get started" }).click()
    await page.getByRole("button", { name: "I understand" }).click()
    await expect(page.getByRole("dialog")).toHaveCount(0)
}

test.describe("accessibility", () => {
    test("landing page", async ({ page }) => {
        await page.goto("/")
        await expect(page.getByText("This is Resume Makinator")).toBeVisible()
        await expectNoNewViolations(page)
    })

    test("privacy dialog", async ({ page }) => {
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await expect(page.getByRole("button", { name: "I understand" })).toBeVisible()
        await expectNoNewViolations(page)
    })

    test("load-failure notice", async ({ page }) => {
        await loadUnreadableRecord(page)
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()
        await expect(page.getByRole("button", { name: "Download copy" })).toBeVisible()
        await expectNoNewViolations(page)
    })

    for (const tab of EDITOR_TABS) {
        test(`${tab} tab`, async ({ page }) => {
            await openEditor(page)
            await page.getByRole("button", { name: tab }).click()
            await expect(page.getByRole("button", { name: tab })).toHaveAttribute("aria-current", "page")
            await expect(page.getByRole("heading", { level: 1, name: tab })).toBeVisible()
            await expectNoNewViolations(page)
        })
    }

    test("About You tab with languages chosen and the language list open", async ({ page }) => {
        await openEditor(page)
        await page.getByRole("button", { name: "Add a language" }).click()
        const languages = page.getByRole("combobox", { name: "Languages" })
        await languages.fill("English")
        await languages.press("Enter")
        await languages.fill("Tag")
        await expect(page.getByRole("option", { name: "Tagalog" })).toBeVisible()
        await expectNoNewViolations(page)
    })

    test("Skills tab with soft skills and a filled core skill", async ({ page }) => {
        await openEditor(page)
        await page.getByRole("button", { name: "Skills" }).click()
        await page.getByRole("button", { name: "Add a soft skill" }).click()
        const softSkills = page.getByRole("combobox", { name: "Soft skills" })
        await softSkills.fill("Teamwork")
        await softSkills.press("Enter")
        await softSkills.press("Escape")
        const list = page.getByTestId("editor-section-coreSkills")
        await list.getByRole("button", { name: "Add a core skill" }).click()
        await list.getByRole("combobox", { name: "Language", exact: true }).fill("Rust")
        await list.getByRole("button", { name: "Add a framework" }).click()
        const frameworks = list.getByRole("combobox", { name: "Frameworks" })
        await frameworks.fill("React")
        await frameworks.press("Enter")
        await frameworks.press("Escape")
        await expectNoNewViolations(page)
    })

    test("Work Experience tab with a filled entry", async ({ page }) => {
        await openEditor(page)
        await page.getByRole("button", { name: "Work Experience" }).click()
        const list = page.getByTestId("editor-section-workExperiences")
        await list.getByRole("button", { name: "Add work experience" }).click()
        await list.getByRole("textbox", { name: "Position" }).fill("Backend Engineer")
        await list.getByRole("textbox", { name: "Company" }).fill("Makinator Labs")
        await list.getByRole("button", { name: "Add work experience" }).click()
        await list.getByRole("button", { name: /Backend Engineer/ }).click()
        await expect(list.getByTestId("sortable-item").first()).toHaveAttribute("data-expanded", "true")
        await expect(list.getByRole("textbox", { name: "Company" })).toHaveValue("Makinator Labs")
        await expectNoNewViolations(page)
    })

    for (const [tab, section, add] of [
        ["Education", "education", "Add education"],
        ["References", "references", "Add a reference"],
        ["Certificates", "certificates", "Add a certificate"],
        ["Achievements", "achievements", "Add an achievement"],
    ]) {
        test(`${tab} tab with an open entry`, async ({ page }) => {
            await openEditor(page)
            await page.getByRole("button", { name: tab, exact: true }).click()
            const list = page.getByTestId(`editor-section-${section}`)
            await list.getByRole("button", { name: add }).click()
            await expect(list.getByTestId("sortable-item").first()).toHaveAttribute("data-expanded", "true")
            await expect(list.getByRole("textbox").first()).toBeVisible()
            await expectNoNewViolations(page)
        })
    }

    for (const { tab, section, add, field } of [
        { tab: "Work Experience", section: "workExperiences", add: "Add work experience", field: "Position" },
        { tab: "Personal Projects", section: "personalProjects", add: "Add a project", field: "Project name" },
    ]) {
        test(`${tab} tab with a bullet line`, async ({ page }) => {
            await openEditor(page)
            await page.getByRole("button", { name: tab }).click()
            const list = page.getByTestId(`editor-section-${section}`)
            await list.getByRole("button", { name: add }).click()
            await list.getByRole("textbox", { name: field, exact: true }).fill("Makinator")
            await list.getByRole("checkbox", { name: "Use bullet points" }).check()
            await list.getByRole("button", { name: "Add a bullet" }).click()
            await list.getByRole("textbox", { name: "Bullet 1" }).fill("Shipped the editor")
            await expectNoNewViolations(page)
        })
    }

    for (const { theme, group } of [
        { theme: "Classic", group: "Modify components" },
        { theme: "Modern", group: "Section layout" },
        { theme: "Modern Alt", group: "Modify components" },
    ]) {
        test(`Template Settings tab with the ${theme} template`, async ({ page }) => {
            await openEditor(page)
            await page.getByRole("button", { name: "Template Settings" }).click()
            await page.getByLabel("Select your theme").selectOption({ label: theme })
            await expect(page.getByRole("group", { name: group })).toBeVisible()
            if (theme !== "Classic") await page.getByRole("button", { name: "Mix your own" }).click()
            await expectNoNewViolations(page)
        })
    }

    test("sections drawer on a phone", async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 812 })
        await openEditor(page)
        await page.getByRole("button", { name: "Open sections" }).click()
        await expect(page.getByRole("dialog", { name: "Resume Makinator" })).toBeVisible()
        await expectNoNewViolations(page)
    })

    test("preview panel with a two-page resume and the zoom menu open", async ({ page }) => {
        await openEditor(page)
        await page.getByRole("textbox", { name: "Name" }).fill("Ada Lovelace")
        await page.getByRole("textbox", { name: "Summary" }).fill("Built booking tools for travel teams.\n".repeat(60))
        const panel = page.getByTestId("editor-preview-panel")
        await expect(panel.getByRole("toolbar", { name: "Preview controls" })).toContainText("1 / 2", {
            timeout: 15_000,
        })
        await expect(panel.getByRole("progressbar")).toHaveCount(0)
        await panel.getByRole("button", { name: "Zoom: Fit page" }).click()
        await expect(page.getByRole("menu")).toBeVisible()
        await expectNoNewViolations(page)
    })

    test("preview fallback on a phone with the PDF ready", async ({ page }) => {
        await page.route(
            (url) => url.pathname.includes("pdf.worker") && !url.searchParams.has("url"),
            (route) => route.abort(),
        )
        await page.setViewportSize({ width: 375, height: 812 })
        await openEditor(page)
        await page.getByRole("textbox", { name: "Name" }).fill("Ada Lovelace")
        await page.getByRole("button", { name: "Preview", exact: true }).click()
        const drawer = page.getByRole("dialog", { name: "Resume preview" })
        await drawer.getByRole("button", { name: "Generate PDF" }).click({ timeout: 15_000 })
        await expect(drawer.getByRole("status")).toContainText("PDF ready", { timeout: 15_000 })
        await expectNoNewViolations(page)
    })

    test("reset dialog", async ({ page }) => {
        await openEditor(page)
        await page.getByRole("button", { name: "Transfer Data" }).click()
        await page.getByRole("button", { name: "Reset" }).click()
        await expect(page.getByRole("dialog")).toBeVisible()
        await expectNoNewViolations(page)
    })

    test("import warning dialog", async ({ page }) => {
        await openEditor(page)
        await page.getByRole("textbox", { name: "Name" }).fill("Ada Lovelace")
        await page.getByRole("button", { name: "Transfer Data" }).click()
        await page.locator('input[type="file"]').setInputFiles(validImportPath)
        await expect(page.getByRole("heading", { name: "Replace current resume data?" })).toBeVisible()
        await expectNoNewViolations(page)
    })
})
