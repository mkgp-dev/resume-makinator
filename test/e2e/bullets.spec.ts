import { expect } from "@playwright/test"
import { expectSaved } from "./savedResume"
import { test } from "./strictStyles"

const SECTIONS = [
    {
        tab: "Work Experience",
        section: "workExperiences",
        add: "Add work experience",
        field: "Position",
        value: "Backend Engineer",
    },
    {
        tab: "Personal Projects",
        section: "personalProjects",
        add: "Add a project",
        field: "Project name",
        value: "Makinator",
    },
]

test.describe("bullet lines", () => {
    for (const { tab, section, add, field, value } of SECTIONS) {
        test(`${tab} adds, edits and removes a bullet and keeps the summary`, async ({ page }) => {
            await page.goto("/")
            await page.getByRole("button", { name: "Get started" }).click()
            await page.getByRole("button", { name: "I understand" }).click()
            await page.getByRole("button", { name: tab, exact: true }).click()

            const entry = page.getByTestId(`editor-section-${section}`)
            await entry.getByRole("button", { name: add }).click()
            await entry.getByRole("textbox", { name: field, exact: true }).fill(value)
            await entry.getByRole("textbox", { name: "Brief summary" }).fill("Kept while bullets are on")

            await entry.getByRole("checkbox", { name: "Use bullet points" }).check()
            const addBullet = entry.getByRole("button", { name: "Add a bullet" })
            await addBullet.click()
            await entry.getByRole("textbox", { name: "Bullet 1" }).fill("Cut build time")
            await addBullet.click()
            await entry.getByRole("textbox", { name: "Bullet 2" }).fill("Wrote the docs")
            await entry.getByRole("textbox", { name: "Bullet 1" }).fill("Cut build time by half")

            await expectSaved(page, {
                [section]: [
                    {
                        bulletType: true,
                        briefSummary: "Kept while bullets are on",
                        bulletSummary: ["Cut build time by half", "Wrote the docs"],
                    },
                ],
            })

            await entry.getByRole("button", { name: "Delete bullet" }).first().click()
            await expect(entry.getByTestId("bullet-row")).toHaveCount(1)
            await expect(addBullet).toBeFocused()
            await expect(entry.getByRole("textbox", { name: "Bullet 1" })).toHaveValue("Wrote the docs")
            await expectSaved(page, { [section]: [{ bulletSummary: ["Wrote the docs"] }] })

            await entry.getByRole("checkbox", { name: "Use bullet points" }).uncheck()
            await expect(entry.getByRole("textbox", { name: "Brief summary" })).toHaveValue("Kept while bullets are on")
            await expectSaved(page, {
                [section]: [
                    { bulletType: false, briefSummary: "Kept while bullets are on", bulletSummary: ["Wrote the docs"] },
                ],
            })

            await entry.getByRole("checkbox", { name: "Use bullet points" }).check()
            await expect(entry.getByRole("textbox", { name: "Bullet 1" })).toHaveValue("Wrote the docs")
        })
    }
})
