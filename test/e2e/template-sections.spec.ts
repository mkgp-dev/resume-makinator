import { expect, test, type Locator, type Page } from "@playwright/test"
import { readFileSync } from "fs"
import path from "path"
import { fileURLToPath } from "url"

const fixturesDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "fixtures")

type Fixture = {
    personalDetails: { fullName: string }
    configuration: { template: string }
    template: Record<string, { sectionOrder?: string[]; sidebarSections?: string[]; mainSections?: string[] }>
}

const readFixture = (name: string) => {
    const filePath = path.join(fixturesDir, name)
    return { filePath, data: JSON.parse(readFileSync(filePath, "utf8")) as Fixture }
}

const readSavedResume = (page: Page) =>
    page.evaluate(
        () =>
            new Promise<unknown>((resolve, reject) => {
                const request = indexedDB.open("rmLocalData")
                request.onerror = () => reject(request.error)
                request.onsuccess = () => {
                    const db = request.result
                    if (!db.objectStoreNames.contains("rmStorage")) {
                        db.close()
                        resolve(null)
                        return
                    }
                    const read = db.transaction("rmStorage").objectStore("rmStorage").get("resumeData")
                    read.onerror = () => reject(read.error)
                    read.onsuccess = () => {
                        db.close()
                        resolve(typeof read.result === "string" ? JSON.parse(read.result).state : null)
                    }
                }
            }),
    )

const expectSaved = (page: Page, state: Record<string, unknown>) =>
    expect.poll(() => readSavedResume(page)).toMatchObject(state)

const importFixture = async (page: Page, { filePath, data }: ReturnType<typeof readFixture>) => {
    await page.goto("/")
    await page.getByRole("button", { name: "Get started" }).click()
    await page.getByRole("button", { name: "I understand" }).click()
    await page.getByRole("button", { name: "Transfer Data" }).click()
    await page.locator('input[type="file"]').setInputFiles(filePath)
    await expectSaved(page, {
        personalDetails: { fullName: data.personalDetails.fullName },
        configuration: { template: data.configuration.template },
    })
    await page.getByRole("button", { name: "Template Settings" }).click()
}

const dragOnto = async (page: Page, source: Locator, target: Locator) => {
    await source.evaluate((element) => element.scrollIntoView({ block: "center" }))
    const from = await source.boundingBox()
    const to = await target.boundingBox()
    if (!from || !to) throw new Error("Section rows did not render for the drag.")

    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
    await page.mouse.down()
    await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 12 })
    await page.mouse.up()
    // dnd-kit swallows every click for 50ms after a drop, so a click right after the drag would be lost.
    await page.waitForTimeout(100)
}

const moveTo = (order: string[], from: number, to: number) => {
    const next = [...order]
    next.splice(to, 0, ...next.splice(from, 1))
    return next
}

const LINEAR_FIXTURES = [
    { file: "resume-import-valid.json", templateId: "whitepaper" },
    { file: "resume-import-classic.json", templateId: "classic" },
    { file: "resume-import-modern-alt.json", templateId: "modern-alt" },
]

const SECTION_LABELS: Record<string, string> = {
    summary: "About me",
    coreSkills: "Core skills",
    workExperiences: "Experience",
    personalProjects: "Personal projects",
    certificates: "Certificates",
    achievements: "Achievements",
    softSkills: "Soft skills",
    education: "Education",
    knownLanguages: "Languages",
    references: "References",
}

test.describe("section order after an import", () => {
    test.use({ viewport: { width: 1440, height: 1200 } })

    for (const { file, templateId } of LINEAR_FIXTURES) {
        test(`${file} imports and its ${templateId} sections reorder and persist after reload`, async ({ page }) => {
            const fixture = readFixture(file)
            const { data } = fixture
            expect(data.configuration.template).toBe(templateId)
            const imported = data.template[templateId].sectionOrder ?? []
            const expected = moveTo(imported, 0, 2)

            await importFixture(page, fixture)

            const panel = page.getByRole("group", { name: "Modify components" })
            const handles = panel.locator('[aria-roledescription="sortable"]')
            const rows = panel.locator('div:has(> [aria-roledescription="sortable"])')
            await expect(rows).toHaveText(imported.map((key) => SECTION_LABELS[key]))

            await dragOnto(page, handles.nth(0), handles.nth(2))

            await expect(rows).toHaveText(expected.map((key) => SECTION_LABELS[key]))
            await expectSaved(page, { template: { [templateId]: { sectionOrder: expected } } })

            await page.reload()
            await page.getByRole("button", { name: "Template Settings" }).click()
            await expect(rows).toHaveText(expected.map((key) => SECTION_LABELS[key]))
        })
    }

    test("resume-import-modern.json imports and its modern zones reorder and persist after reload", async ({
        page,
    }) => {
        const fixture = readFixture("resume-import-modern.json")
        const { data } = fixture
        expect(data.configuration.template).toBe("modern")
        const sidebar = data.template.modern.sidebarSections ?? []
        const main = data.template.modern.mainSections ?? []
        const [firstSidebar] = sidebar
        const [firstMain] = main
        const expectedSidebar = [...sidebar.slice(1), firstSidebar, firstMain]
        const expectedMain = main.slice(1)

        await importFixture(page, fixture)

        const sidebarZone = page.getByTestId("modern-sidebar-sections")
        const mainZone = page.getByTestId("modern-main-sections")
        const sectionIds = (zone: Locator) =>
            zone
                .locator('[data-testid^="modern-section-"]')
                .evaluateAll((rows) =>
                    rows.map((row) => row.getAttribute("data-testid")?.replace("modern-section-", "")),
                )
        await expect.poll(() => sectionIds(sidebarZone)).toEqual(sidebar)
        await expect.poll(() => sectionIds(mainZone)).toEqual(main)

        await dragOnto(
            page,
            page.getByTestId(`modern-section-${firstSidebar}`),
            page.getByTestId(`modern-section-${sidebar[sidebar.length - 1]}`),
        )
        await page.getByTestId(`modern-move-${firstMain}`).click()

        await expect.poll(() => sectionIds(sidebarZone)).toEqual(expectedSidebar)
        await expect.poll(() => sectionIds(mainZone)).toEqual(expectedMain)
        await expectSaved(page, {
            template: { modern: { sidebarSections: expectedSidebar, mainSections: expectedMain } },
        })

        await page.reload()
        await page.getByRole("button", { name: "Template Settings" }).click()
        await expect.poll(() => sectionIds(sidebarZone)).toEqual(expectedSidebar)
        await expect.poll(() => sectionIds(mainZone)).toEqual(expectedMain)
    })
})
