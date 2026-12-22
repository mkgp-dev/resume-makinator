import { expect, type Locator, type Page } from "@playwright/test"
import { expectSaved } from "./savedResume"
import { settled } from "./settled"
import { test } from "./strictStyles"

type SectionCase = {
    tab: string
    section: string
    add: string
    field: string
    key: string
    values: [string, string]
}

const SECTIONS: SectionCase[] = [
    {
        tab: "Education",
        section: "education",
        add: "Add education",
        field: "Degree",
        key: "courseDegree",
        values: ["BS Physics", "MS Chemistry"],
    },
    {
        tab: "References",
        section: "references",
        add: "Add a reference",
        field: "Name",
        key: "fullName",
        values: ["Grace Hopper", "Ada Lovelace"],
    },
    {
        tab: "Skills",
        section: "coreSkills",
        add: "Add a core skill",
        field: "Language",
        key: "devLanguage",
        values: ["Python", "Rust"],
    },
    {
        tab: "Work Experience",
        section: "workExperiences",
        add: "Add work experience",
        field: "Position",
        key: "jobTitle",
        values: ["Backend Engineer", "Frontend Engineer"],
    },
    {
        tab: "Personal Projects",
        section: "personalProjects",
        add: "Add a project",
        field: "Project name",
        key: "projectName",
        values: ["Makinator", "Tracker"],
    },
    {
        tab: "Certificates",
        section: "certificates",
        add: "Add a certificate",
        field: "Name",
        key: "certificateName",
        values: ["CS50x", "AWS SAA"],
    },
    {
        tab: "Achievements",
        section: "achievements",
        add: "Add an achievement",
        field: "Name",
        key: "achievementName",
        values: ["Dean's list", "Hackathon winner"],
    },
]

const editEntry = async (page: Page, entry: Locator, { section, field }: SectionCase, value: string) => {
    if (section === "coreSkills") {
        await entry.getByRole("combobox", { name: field, exact: true }).fill(value)
        await page.getByRole("option", { name: value, exact: true }).click()
        return
    }
    await entry.getByRole("textbox", { name: field, exact: true }).fill(value)
}

const dragBelow = async (page: Page, source: Locator, target: Locator) => {
    await settled(page)
    const handleBox = await source.getByTestId("sortable-handle").boundingBox()
    const targetBox = await target.boundingBox()
    if (!handleBox || !targetBox) throw new Error("Sortable entries did not render.")

    await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2)
    await page.mouse.down()
    await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height * 0.78, { steps: 10 })
    await page.mouse.up()
    // dnd-kit swallows every click for 50ms after a drop, so a click right after the drag would be lost.
    await page.waitForTimeout(100)
}

test.describe("list sections", () => {
    for (const sectionCase of SECTIONS) {
        const { tab, section, add, key, values } = sectionCase
        const [first, second] = values

        test(`${tab} adds, edits, reorders and removes entries`, async ({ page }) => {
            await page.setViewportSize({ width: 1440, height: 900 })
            await page.goto("/")
            await page.getByRole("button", { name: "Get started" }).click()
            await page.getByRole("button", { name: "I understand" }).click()
            await page.getByRole("button", { name: tab, exact: true }).click()

            const list = page.getByTestId(`editor-section-${section}`)
            const entries = list.getByTestId("sortable-item")

            for (const value of values) {
                await list.getByRole("button", { name: add }).click()
                await editEntry(page, entries.last(), sectionCase, value)
            }

            await expect(entries).toHaveCount(2)
            await expectSaved(page, { [section]: [{ [key]: first }, { [key]: second }] })

            await dragBelow(page, entries.first(), entries.nth(1))

            await expect(entries.first()).toContainText(second)
            await expect(entries.nth(1)).toContainText(first)
            await expectSaved(page, { [section]: [{ [key]: second }, { [key]: first }] })

            await entries.filter({ hasText: second }).getByLabel("Delete item").click()

            await expect(entries).toHaveCount(1)
            await expect(entries.first()).toContainText(first)
            await expectSaved(page, { [section]: [{ [key]: first }] })
        })
    }
})
