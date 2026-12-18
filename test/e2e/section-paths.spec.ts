import { expect, type Page } from "@playwright/test"
import { test } from "./strictStyles"

type Section = { path: string; label: string; title: string }

const ABOUT: Section = { path: "/about", label: "About You", title: "About You | Resume Makinator" }
const EDUCATION: Section = { path: "/education", label: "Education", title: "Education | Resume Makinator" }
const WORK: Section = { path: "/work", label: "Work Experience", title: "Work Experience | Resume Makinator" }
const SKILL: Section = { path: "/skill", label: "Skills", title: "Skills | Resume Makinator" }
const CERTIFICATE: Section = { path: "/certificate", label: "Certificates", title: "Certificates | Resume Makinator" }

const sidebarButton = (page: Page, label: string) =>
    page.getByTestId("editor-sidebar-desktop").getByRole("button", { name: label, exact: true })

const expectSection = async (page: Page, { path, label, title }: Section) => {
    await expect(page).toHaveURL(new RegExp(`${path}$`))
    await expect(page).toHaveTitle(title)
    await expect(sidebarButton(page, label)).toHaveAttribute("aria-current", "page")
}

const startEditing = async (page: Page) => {
    await page.goto("/")
    await page.getByRole("button", { name: "Get started" }).click()
    await page.getByRole("button", { name: "I understand" }).click()
    await expectSection(page, ABOUT)
}

test.describe("section paths", () => {
    test("back and forward move between the sections that were opened", async ({ page }) => {
        await startEditing(page)

        await sidebarButton(page, EDUCATION.label).click()
        await expectSection(page, EDUCATION)
        await expect(page.getByRole("heading", { level: 1, name: "Education" })).toBeVisible()
        await sidebarButton(page, WORK.label).click()
        await expectSection(page, WORK)

        await page.goBack()
        await expectSection(page, EDUCATION)
        await expect(page.getByRole("heading", { level: 1, name: "Education" })).toBeVisible()
        await page.goBack()
        await expectSection(page, ABOUT)
        await expect(page.getByRole("textbox", { name: "Name" })).toBeVisible()
        await page.goForward()
        await expectSection(page, EDUCATION)
        await page.goForward()
        await expectSection(page, WORK)

        await page.goBack()
        await page.goBack()
        await page.goBack()
        await expect(page).toHaveURL(/\/$/)
        await expect(page.getByRole("button", { name: "Get started" })).toBeVisible()
    })

    test("a reload on a section keeps that section", async ({ page }) => {
        await startEditing(page)
        await sidebarButton(page, SKILL.label).click()
        await expectSection(page, SKILL)

        await page.reload()

        await expectSection(page, SKILL)
        await expect(page.getByRole("heading", { level: 2, name: "Common" })).toBeVisible()
    })

    test("a deep link opened in a fresh tab shows its section", async ({ context, page }) => {
        await startEditing(page)

        const tab = await context.newPage()
        await tab.goto(CERTIFICATE.path)

        await expectSection(tab, CERTIFICATE)
        await expect(tab.getByRole("heading", { level: 1, name: "Certificates" })).toBeVisible()
        await expectSection(page, ABOUT)
    })
})
