import { expect, type Locator, type Page } from "@playwright/test"
import { readFileSync } from "fs"
import path from "path"
import { fileURLToPath } from "url"
import { test } from "./strictStyles"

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

// dnd-kit's KeyboardSensor adds its arrow-key listener in a setTimeout after pick-up.
const afterPickUp = (page: Page) => page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 0)))

const keyboardMoveDown = async (page: Page, order: string[], steps: number) => {
    const [moved, ...below] = order.map((key) => SECTION_LABELS[key])
    const announcer = page.getByRole("status").filter({ hasText: /Picked up|is over|dropped over/ })
    const handle = page.getByRole("button", { name: `Reorder ${moved}`, exact: true })
    await handle.focus()
    await page.keyboard.press("Space")
    await expect(handle).toHaveAttribute("aria-pressed", "true")
    await afterPickUp(page)
    for (const over of below.slice(0, steps)) {
        await page.keyboard.press("ArrowDown")
        await expect(announcer).toHaveText(`${moved} is over ${over}.`)
    }
    await page.keyboard.press("Space")
    await expect(announcer).toHaveText(`${moved} dropped over ${below[steps - 1]}.`)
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

        test(`${file} reorders its ${templateId} sections by keyboard and hides one with its switch`, async ({
            page,
        }) => {
            const fixture = readFixture(file)
            const imported = fixture.data.template[templateId].sectionOrder ?? []
            const expected = moveTo(imported, 0, 2)
            const [first] = imported

            await importFixture(page, fixture)

            const panel = page.getByRole("group", { name: "Modify components" })
            const rows = panel.locator('div:has(> [aria-roledescription="sortable"])')
            await keyboardMoveDown(page, imported, 2)

            await expect(rows).toHaveText(expected.map((key) => SECTION_LABELS[key]))
            await expect(panel.getByRole("button", { name: `Reorder ${SECTION_LABELS[first]}` })).toBeFocused()
            await expectSaved(page, { template: { [templateId]: { sectionOrder: expected } } })

            const toggle = panel.getByRole("switch", { name: `Show ${SECTION_LABELS[first]}`, exact: true })
            await expect(toggle).toBeChecked()
            await toggle.press("Space")
            await expect(toggle).not.toBeChecked()
            await expect(rows).toHaveText(expected.map((key) => SECTION_LABELS[key]))
            await expectSaved(page, { enableInRender: { [first]: false } })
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

    test("resume-import-modern.json reorders and moves its modern sections by keyboard and hides one with its switch", async ({
        page,
    }) => {
        const fixture = readFixture("resume-import-modern.json")
        const sidebar = fixture.data.template.modern.sidebarSections ?? []
        const main = fixture.data.template.modern.mainSections ?? []
        const [firstSidebar] = sidebar
        const [firstMain] = main
        const expectedSidebar = [...moveTo(sidebar, 0, 2), firstMain]
        const expectedMain = main.slice(1)

        await importFixture(page, fixture)

        const layout = page.getByRole("group", { name: "Section layout" })
        const sectionIds = (zone: string) =>
            page
                .getByTestId(`modern-${zone}-sections`)
                .locator('[data-testid^="modern-section-"]')
                .evaluateAll((rows) =>
                    rows.map((row) => row.getAttribute("data-testid")?.replace("modern-section-", "")),
                )
        await expect.poll(() => sectionIds("sidebar")).toEqual(sidebar)

        await keyboardMoveDown(page, sidebar, 2)
        await expect.poll(() => sectionIds("sidebar")).toEqual(moveTo(sidebar, 0, 2))
        await expect(layout.getByRole("button", { name: `Reorder ${SECTION_LABELS[firstSidebar]}` })).toBeFocused()

        const move = layout.getByRole("button", { name: `Move to sidebar: ${SECTION_LABELS[firstMain]}`, exact: true })
        await move.focus()
        await page.keyboard.press("Enter")
        await expect.poll(() => sectionIds("sidebar")).toEqual(expectedSidebar)
        await expect.poll(() => sectionIds("main")).toEqual(expectedMain)

        const toggle = layout.getByRole("switch", { name: `Show ${SECTION_LABELS[firstMain]}`, exact: true })
        await expect(toggle).toBeChecked()
        await toggle.press("Space")
        await expect(toggle).not.toBeChecked()
        await expectSaved(page, {
            enableInRender: { [firstMain]: false },
            template: { modern: { sidebarSections: expectedSidebar, mainSections: expectedMain } },
        })
    })

    test("a section row keeps its height while it is dragged over a taller row on a phone", async ({ page }) => {
        await importFixture(page, readFixture("resume-import-modern.json"))
        await page.setViewportSize({ width: 360, height: 1200 })
        const row = page.getByTestId("modern-section-workExperiences")
        const taller = page.getByTestId("modern-section-personalProjects")
        await row.evaluate((element) => element.scrollIntoView({ block: "center" }))
        const before = await row.boundingBox()
        const target = await taller.boundingBox()
        const handle = await row.getByRole("button", { name: "Reorder Experience", exact: true }).boundingBox()
        if (!before || !target || !handle) throw new Error("Section rows did not render for the drag.")
        expect(target.height).toBeGreaterThan(before.height + 1)

        await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2)
        await page.mouse.down()
        await page.mouse.move(handle.x + handle.width / 2, target.y + target.height / 2, { steps: 12 })
        await expect(row).toHaveAttribute("data-dragging", "true")
        await expect(
            page.getByRole("status").filter({ hasText: "Experience is over Personal projects." }),
        ).toBeAttached()

        expect((await row.boundingBox())?.height).toBeCloseTo(before.height, 0)
        await page.mouse.up()
    })

    test("a press that slips sideways on a switch or a move button acts on it and drags no row", async ({ page }) => {
        await importFixture(page, readFixture("resume-import-modern.json"))
        const layout = page.getByRole("group", { name: "Section layout" })
        const slipPress = async (control: Locator) => {
            await control.evaluate((element) => element.scrollIntoView({ block: "center" }))
            const box = await control.boundingBox()
            if (!box) throw new Error("The control did not render.")
            const x = box.x + box.width / 2
            const y = box.y + box.height / 2
            await page.mouse.move(x - 4, y)
            await page.mouse.down()
            await page.mouse.move(x + 4, y, { steps: 4 })
            await page.mouse.up()
        }

        const toggle = layout.getByRole("switch", { name: "Show About me", exact: true })
        await expect(toggle).toBeChecked()
        await slipPress(toggle)
        await expect(toggle).not.toBeChecked()
        await expectSaved(page, { enableInRender: { summary: false } })

        await slipPress(layout.getByRole("button", { name: "Move to main content: About me", exact: true }))
        await expect(page.getByTestId("modern-main-sections").getByTestId("modern-section-summary")).toBeVisible()
    })
})
