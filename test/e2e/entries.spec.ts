import { expect, type Locator, type Page } from "@playwright/test"
import { expectSaved } from "./savedResume"
import { settled } from "./settled"
import { test } from "./strictStyles"

test.describe("resume editor", () => {
    test("bullet mode and delete actions animate before removal", async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 900 })
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("button", { name: "Work Experience" }).click()
        await page.getByRole("button", { name: "Add work experience" }).click()

        const bulletToggle = page.getByRole("checkbox", { name: "Use bullet points" }).first()
        await bulletToggle.click()

        const bulletPanel = page.getByTestId("bullet-list-panel").first()
        await expect(bulletPanel).toBeVisible()
        expect(await bulletPanel.evaluate((element) => getComputedStyle(element).animationName)).not.toBe("none")

        await page.getByRole("button", { name: "Add a bullet" }).click()

        const bulletRow = page.getByTestId("bullet-row").first()
        await expect(bulletRow).toBeVisible()
        expect(await bulletRow.evaluate((element) => getComputedStyle(element).animationName)).not.toBe("none")

        await page.getByRole("button", { name: "Delete bullet" }).first().click()
        await expect(bulletRow).toHaveAttribute("data-state", "removing")
        await expect(page.getByTestId("bullet-row")).toHaveCount(0)

        await page.getByRole("button", { name: "Add work experience" }).click()
        await expect(page.getByTestId("sortable-item")).toHaveCount(2)

        const firstSortableItem = page.getByTestId("sortable-item").first()
        await page.getByLabel("Delete item").first().click()
        await expect(firstSortableItem).toHaveAttribute("data-state", "removing")
        await expect(page.getByTestId("sortable-item")).toHaveCount(1)
    })

    test("dragging repeated entries uses modify-components-style displacement before drop", async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 900 })
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("button", { name: "Work Experience" }).click()
        await page.getByRole("button", { name: "Add work experience" }).click()
        await page.getByRole("textbox", { name: "Position" }).fill("Backend Engineer")
        await page.getByRole("button", { name: "Add work experience" }).click()
        await page.getByRole("textbox", { name: "Position" }).last().fill("Frontend Engineer")

        const dragHandle = page.getByTestId("sortable-handle").first()
        const targetCard = page.getByTestId("sortable-item").nth(1)
        const backendCard = page.getByTestId("sortable-item").filter({ hasText: "Backend Engineer" })
        const frontendCard = page.getByTestId("sortable-item").filter({ hasText: "Frontend Engineer" })
        await settled(page)
        const handleBox = await dragHandle.boundingBox()
        const firstBox = await backendCard.boundingBox()
        const targetBox = await targetCard.boundingBox()

        if (!handleBox || !firstBox || !targetBox) {
            throw new Error("Sortable handles did not render for drag feedback test.")
        }

        await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2)
        await page.mouse.down()
        await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height * 0.78, { steps: 10 })

        await expect(backendCard).toHaveAttribute("data-state", "dragging")

        await expect.poll(async () => (await frontendCard.boundingBox())?.y ?? Infinity).toBeLessThan(targetBox.y - 8)

        await page.mouse.up()
        await expect(page.getByTestId("sortable-item").first()).toContainText("Frontend Engineer")
        await expect(page.getByTestId("sortable-item").nth(1)).toContainText("Backend Engineer")
    })

    test("repeated-entry sorting uses a single vertical row layout like modify components", async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 900 })
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("button", { name: "Work Experience" }).click()
        await page.getByRole("button", { name: "Add work experience" }).click()
        await page.getByRole("textbox", { name: "Position" }).fill("Backend Engineer")
        await page.getByRole("button", { name: "Add work experience" }).click()

        const firstItem = page.getByTestId("sortable-item").first()
        const dragHandle = page.getByTestId("sortable-handle").first()
        const summaryToggle = firstItem.locator("button[aria-expanded]").first()
        const deleteButton = page.getByLabel("Delete item").first()

        await settled(page)
        const handleBox = await dragHandle.boundingBox()
        const summaryBox = await summaryToggle.boundingBox()
        const deleteBox = await deleteButton.boundingBox()
        const firstItemBox = await firstItem.boundingBox()

        if (!handleBox || !summaryBox || !deleteBox || !firstItemBox) {
            throw new Error("Sortable row controls did not render for layout verification.")
        }

        const handleCenterY = handleBox.y + handleBox.height / 2
        const summaryCenterY = summaryBox.y + summaryBox.height / 2
        const deleteCenterY = deleteBox.y + deleteBox.height / 2

        expect(Math.abs(handleCenterY - summaryCenterY)).toBeLessThan(8)
        expect(Math.abs(deleteCenterY - summaryCenterY)).toBeLessThan(8)
        expect(handleBox.x).toBeLessThan(summaryBox.x)
        expect(summaryBox.x + summaryBox.width).toBeLessThan(deleteBox.x)

        await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2)
        await page.mouse.down()
        await page.mouse.move(handleBox.x + handleBox.width / 2 + 80, handleBox.y + handleBox.height + 64, {
            steps: 10,
        })

        const draggingItemBox = await firstItem.boundingBox()
        if (!draggingItemBox) {
            throw new Error("Sortable item disappeared while verifying vertical-only drag.")
        }

        expect(Math.abs(draggingItemBox.x - firstItemBox.x)).toBeLessThan(2)

        await page.mouse.up()
    })

    test("dragging an entry into the first slot stays inside the list", async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 900 })
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("button", { name: "Education" }).click()
        await page.getByRole("button", { name: "Add education" }).click()
        await page.getByRole("button", { name: "Add education" }).click()
        await page.getByRole("button", { name: "Add education" }).click()

        const firstItem = page.getByTestId("sortable-item").first()
        const activeItem = page.getByTestId("sortable-item").nth(2)
        const activeHandle = page.getByTestId("sortable-handle").nth(2)
        await settled(page)
        const activeHandleBox = await activeHandle.boundingBox()
        const firstItemBox = await firstItem.boundingBox()

        if (!activeHandleBox || !firstItemBox) {
            throw new Error("Education sortable controls did not render for first-slot drag test.")
        }

        await page.mouse.move(
            activeHandleBox.x + activeHandleBox.width / 2,
            activeHandleBox.y + activeHandleBox.height / 2,
        )
        await page.mouse.down()
        await page.mouse.move(firstItemBox.x + firstItemBox.width / 2, firstItemBox.y - 64, { steps: 12 })

        await expect(activeItem).toHaveAttribute("data-state", "dragging")
        const draggingBox = await activeItem.boundingBox()
        if (!draggingBox) {
            throw new Error("Active sortable item disappeared while dragging into the first slot.")
        }

        expect(draggingBox.y).toBeGreaterThanOrEqual(firstItemBox.y - 2)

        await page.mouse.up()
    })

    test("dragging the second entry into the first slot stays inside the list", async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 900 })
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("button", { name: "Education" }).click()
        await page.getByRole("button", { name: "Add education" }).click()
        await page.getByRole("button", { name: "Add education" }).click()
        await page.getByRole("button", { name: "Add education" }).click()

        const firstItem = page.getByTestId("sortable-item").first()
        const activeItem = page.getByTestId("sortable-item").nth(1)
        const activeHandle = page.getByTestId("sortable-handle").nth(1)
        await settled(page)
        const activeHandleBox = await activeHandle.boundingBox()
        const firstItemBox = await firstItem.boundingBox()

        if (!activeHandleBox || !firstItemBox) {
            throw new Error("Education sortable controls did not render for second-to-first drag test.")
        }

        await page.mouse.move(
            activeHandleBox.x + activeHandleBox.width / 2,
            activeHandleBox.y + activeHandleBox.height / 2,
        )
        await page.mouse.down()
        await page.mouse.move(firstItemBox.x + firstItemBox.width / 2, firstItemBox.y - 64, { steps: 12 })

        await expect(activeItem).toHaveAttribute("data-state", "dragging")
        const draggingBox = await activeItem.boundingBox()
        if (!draggingBox) {
            throw new Error("Second sortable item disappeared while dragging into the first slot.")
        }

        expect(draggingBox.y).toBeGreaterThanOrEqual(firstItemBox.y - 2)

        await page.mouse.up()
    })

    test("repeated entries collapse into accordions and still reorder when collapsed", async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 900 })
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("button", { name: "Work Experience" }).click()
        await page.getByRole("button", { name: "Add work experience" }).click()
        await page.getByRole("textbox", { name: "Position" }).fill("Backend Engineer")

        await page.getByRole("button", { name: "Add work experience" }).click()
        await page.getByRole("textbox", { name: "Position" }).last().fill("Frontend Engineer")

        const backendAccordion = page.getByRole("button", { name: /Backend Engineer/i })
        await expect(backendAccordion).toBeVisible()

        await backendAccordion.click()
        await expect(page.getByTestId("sortable-item").first()).toHaveAttribute("data-expanded", "true")

        const frontendAccordion = page.getByRole("button", { name: /Frontend Engineer/i })
        await frontendAccordion.click()
        await expect(page.getByTestId("sortable-item").first()).toHaveAttribute("data-expanded", "false")
        await expect(page.getByLabel("Position")).toHaveCount(1)

        const dragHandle = page.getByTestId("sortable-handle").first()
        const targetCard = page.getByTestId("sortable-item").nth(1)
        await settled(page)
        const handleBox = await dragHandle.boundingBox()
        const targetBox = await targetCard.boundingBox()

        if (!handleBox || !targetBox) {
            throw new Error("Accordion drag handles did not render.")
        }

        await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2)
        await page.mouse.down()
        await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height * 0.78, { steps: 10 })
        await page.mouse.up()
        await expect(page.getByTestId("sortable-item").first()).toContainText("Frontend Engineer")
        await expect(page.getByTestId("sortable-item").nth(1)).toContainText("Backend Engineer")
    })

    test("dragging the last repeated entry keeps the real item visible without a separate overlay ghost", async ({
        page,
    }) => {
        await page.setViewportSize({ width: 1440, height: 900 })
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("button", { name: "Work Experience" }).click()

        const labels = ["First Engineer", "Second Engineer", "Third Engineer", "Fourth Engineer"]
        for (const label of labels) {
            await page.getByRole("button", { name: "Add work experience" }).click()
            await page.getByRole("textbox", { name: "Position" }).last().fill(label)
        }

        const lastHandle = page.getByTestId("sortable-handle").last()
        const lastCard = page.getByTestId("sortable-item").last()
        await settled(page)
        const handleBox = await lastHandle.boundingBox()
        const lastCardBox = await lastCard.boundingBox()

        if (!handleBox || !lastCardBox) {
            throw new Error("Last sortable entry did not render for drag preview test.")
        }

        await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2)
        await page.mouse.down()
        await page.mouse.move(lastCardBox.x + lastCardBox.width / 2 - 20, lastCardBox.y - 24, { steps: 12 })

        await expect(lastCard).toHaveAttribute("data-state", "dragging")
        await expect(lastCard).toBeVisible()
        await expect(page.getByTestId("sortable-drag-overlay")).toHaveCount(0)

        await page.mouse.up()
    })

    test("expanded repeated entries hide their inputs while dragging and restore after drop", async ({ page }) => {
        await page.setViewportSize({ width: 1440, height: 900 })
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("button", { name: "Work Experience" }).click()
        await page.getByRole("button", { name: "Add work experience" }).click()
        await page.getByRole("textbox", { name: "Position" }).first().fill("Lead Engineer")
        await page.getByRole("textbox", { name: "Company" }).first().fill("OpenAI")
        await page.getByRole("button", { name: "Add work experience" }).click()
        await page.getByRole("textbox", { name: "Position" }).last().fill("Support Engineer")

        const leadItem = page.getByTestId("sortable-item").filter({ hasText: "Lead Engineer" })
        await leadItem.locator("button[aria-expanded]").click()

        const companyField = page.getByRole("textbox", { name: "Company" }).first()
        const dragHandle = leadItem.getByTestId("sortable-handle")
        const targetCard = page.getByTestId("sortable-item").filter({ hasText: "Support Engineer" })
        await settled(page)
        const handleBox = await dragHandle.boundingBox()
        const leadBox = await leadItem.boundingBox()
        const targetBox = await targetCard.boundingBox()

        if (!handleBox || !leadBox || !targetBox) {
            throw new Error("Expanded sortable item did not render for drag-stability test.")
        }

        await expect(leadItem).toHaveAttribute("data-expanded", "true")
        await expect(companyField).toBeVisible()

        await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2)
        await page.mouse.down()
        await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height * 0.78, { steps: 10 })

        await expect(leadItem).toHaveAttribute("data-state", "dragging")
        await expect(leadItem).toHaveAttribute("data-expanded", "true")
        await expect(companyField).toBeHidden()
        const draggingBox = await leadItem.boundingBox()
        if (!draggingBox) {
            throw new Error("Expanded sortable item disappeared while dragging.")
        }
        expect(draggingBox.y).toBeGreaterThan(leadBox.y - 8)
        expect(draggingBox.height).toBeLessThan(leadBox.height * 0.6)

        await page.mouse.up()
        await expect(page.getByTestId("sortable-item").filter({ hasText: "Lead Engineer" })).toHaveAttribute(
            "data-expanded",
            "true",
        )
        await expect(companyField).toBeVisible()
    })

    test("a closed entry dragged over an open one keeps its height and hides the fields under it", async ({ page }) => {
        await openSection(page, "Skills")
        const list = page.getByTestId("editor-section-coreSkills")
        const entries = list.getByTestId("sortable-item")
        await list.getByRole("button", { name: "Add a core skill" }).click()
        await list.getByRole("button", { name: "Add a core skill" }).click()

        const closed = entries.first()
        await expect(closed).toHaveAttribute("data-expanded", "false")
        await expect(entries.nth(1)).toHaveAttribute("data-expanded", "true")
        await settled(page)
        const before = await closed.boundingBox()
        const handle = await closed.getByTestId("sortable-handle").boundingBox()
        const open = await entries.nth(1).boundingBox()
        if (!before || !handle || !open) throw new Error("Sortable entries did not render.")
        expect(open.height).toBeGreaterThan(before.height * 2)

        await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2)
        await page.mouse.down()
        await page.mouse.move(handle.x + handle.width / 2, open.y + open.height / 2, { steps: 10 })
        await expect(closed).toHaveAttribute("data-state", "dragging")
        await transitionsEnd(closed)

        expect((await closed.boundingBox())?.height).toBeCloseTo(before.height, 0)
        const cardBackground = await closed.evaluate((element) =>
            [element, ...element.querySelectorAll("div")]
                .map((box) => getComputedStyle(box).backgroundColor)
                .find((color) => color !== "rgba(0, 0, 0, 0)"),
        )
        expect(cardBackground).toBeDefined()
        expect(cardBackground).not.toContain("/")
        await page.mouse.up()
    })

    test("an empty list shows a hint, and adding opens the new entry with its first field focused", async ({
        page,
    }) => {
        await openSection(page, "Certificates")
        const list = page.getByTestId("editor-section-certificates")

        await expect(list.getByText("Start with your most recent one")).toBeVisible()
        await expect(list.getByTestId("sortable-item")).toHaveCount(0)

        await list.getByRole("button", { name: "Add a certificate" }).click()

        await expect(list.getByText("Start with your most recent one")).toHaveCount(0)
        await expect(list.getByRole("textbox", { name: "Name", exact: true })).toBeFocused()
        await expect(list.getByTestId("sortable-item")).toHaveAttribute("data-expanded", "true")
        await expect(list.getByRole("button", { name: /Untitled certificate/ })).toHaveAttribute(
            "aria-expanded",
            "true",
        )
    })

    test("Work Experience reorders by pointer and by keyboard, announces each move and saves the order", async ({
        page,
    }) => {
        await openSection(page, "Work Experience")
        const list = page.getByTestId("editor-section-workExperiences")
        const entries = list.getByTestId("sortable-item")
        const announcer = page.getByRole("status").filter({ hasText: /Picked up|moved to|dropped at|cancelled/ })

        for (const title of ["Backend Engineer", "Frontend Engineer"]) {
            await list.getByRole("button", { name: "Add work experience" }).click()
            await list.getByRole("textbox", { name: "Position" }).last().fill(title)
        }
        await expectSaved(page, {
            workExperiences: [{ jobTitle: "Backend Engineer" }, { jobTitle: "Frontend Engineer" }],
        })

        await settled(page)
        const handleBox = await entries.first().getByTestId("sortable-handle").boundingBox()
        const targetBox = await entries.nth(1).boundingBox()
        if (!handleBox || !targetBox) throw new Error("Sortable entries did not render.")
        await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2)
        await page.mouse.down()
        await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height * 0.78, { steps: 10 })
        await page.mouse.up()

        await expect(entries.first()).toContainText("Frontend Engineer")
        await expectSaved(page, {
            workExperiences: [{ jobTitle: "Frontend Engineer" }, { jobTitle: "Backend Engineer" }],
        })

        const handle = entries.first().getByTestId("sortable-handle")
        await handle.focus()
        await page.keyboard.press("Space")
        await expect(entries.first()).toHaveAttribute("data-state", "dragging")
        await expect(announcer).toHaveText("Picked up Frontend Engineer, position 1 of 2.")
        await afterPickUp(page)
        await page.keyboard.press("ArrowDown")
        await expect(announcer).toHaveText("Frontend Engineer moved to position 2 of 2.")
        await page.keyboard.press("Space")

        await expect(announcer).toHaveText("Frontend Engineer dropped at position 2 of 2.")
        await expect(entries.first()).toContainText("Backend Engineer")
        await expect(entries.nth(1)).toContainText("Frontend Engineer")
        await expect(entries.nth(1).getByTestId("sortable-handle")).toBeFocused()
        await expectSaved(page, {
            workExperiences: [{ jobTitle: "Backend Engineer" }, { jobTitle: "Frontend Engineer" }],
        })

        await page.keyboard.press("Space")
        await expect(announcer).toHaveText("Picked up Frontend Engineer, position 2 of 2.")
        await afterPickUp(page)
        await page.keyboard.press("ArrowUp")
        await expect(announcer).toHaveText("Frontend Engineer moved to position 1 of 2.")
        await page.keyboard.press("Escape")

        await expect(announcer).toHaveText("Move cancelled. Frontend Engineer stays at position 2 of 2.")
        await expect(entries.nth(1)).toContainText("Frontend Engineer")
        await expectSaved(page, {
            workExperiences: [{ jobTitle: "Backend Engineer" }, { jobTitle: "Frontend Engineer" }],
        })
    })

    test("the keyboard moves a collapsed entry past an expanded one, which stays expanded", async ({ page }) => {
        await openSection(page, "Education")
        const list = page.getByTestId("editor-section-education")
        const entries = list.getByTestId("sortable-item")
        const announcer = page.getByRole("status").filter({ hasText: /Picked up|moved to|dropped at/ })

        for (const degree of ["BS Physics", "MS Chemistry"]) {
            await list.getByRole("button", { name: "Add education" }).click()
            await list.getByRole("textbox", { name: "Degree" }).last().fill(degree)
        }
        await expect(entries.nth(1)).toHaveAttribute("data-expanded", "true")
        await settled(page)

        await entries.first().getByTestId("sortable-handle").focus()
        await page.keyboard.press("Space")
        await expect(announcer).toHaveText("Picked up BS Physics, position 1 of 2.")
        await afterPickUp(page)
        await page.keyboard.press("ArrowDown")
        await expect(announcer).toHaveText("BS Physics moved to position 2 of 2.")
        await page.keyboard.press("Space")

        await expect(entries.first()).toContainText("MS Chemistry")
        await expect(entries.first()).toHaveAttribute("data-expanded", "true")
        await expectSaved(page, { education: [{ courseDegree: "MS Chemistry" }, { courseDegree: "BS Physics" }] })
    })

    test("a new entry below the fold scrolls into view above the add row", async ({ page }) => {
        await openSection(page, "Education")
        await page.setViewportSize({ width: 1440, height: 560 })
        const list = page.getByTestId("editor-section-education")
        const entries = list.getByTestId("sortable-item")
        const add = list.getByRole("button", { name: "Add education" })
        for (let count = 1; count <= 6; count += 1) {
            await add.click()
            await expect(entries).toHaveCount(count)
        }
        await entries.last().locator("button[aria-expanded]").click()
        await settled(page)

        await add.click()
        await expect(entries).toHaveCount(7)
        await expect(entries.last().getByRole("button", { name: "Delete item" })).toBeInViewport({ ratio: 1 })
        await expect(entries.last().getByRole("textbox").last()).toBeInViewport({ ratio: 1 })
        await expect(entries.last().getByRole("textbox", { name: "Degree" })).toBeFocused()

        await settled(page)
        const last = await entries.last().boundingBox()
        const row = await add.boundingBox()
        if (!last || !row) throw new Error("The education list did not render.")
        expect(row.y).toBeGreaterThanOrEqual(last.y + last.height)
    })

    test("dropping a closed entry changes no card's height", async ({ page }) => {
        await openSection(page, "Education")
        const entries = page.getByTestId("sortable-item")
        for (const degree of ["First", "Second", "Third"]) {
            await page.getByRole("button", { name: "Add education" }).click()
            await page.getByRole("textbox", { name: "Degree" }).last().fill(degree)
        }
        await entries.filter({ hasText: "First" }).locator("button[aria-expanded]").click()

        for (const { dragged, target, order } of [
            { dragged: "Second", target: "First", order: ["Second", "First", "Third"] },
            { dragged: "Third", target: "Second", order: ["Third", "Second", "First"] },
        ]) {
            await settled(page)
            const handle = await entries.filter({ hasText: dragged }).getByTestId("sortable-handle").boundingBox()
            const over = await entries.filter({ hasText: target }).boundingBox()
            if (!handle || !over) throw new Error("Sortable entries did not render.")
            await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2)
            await page.mouse.down()
            await page.mouse.move(handle.x + handle.width / 2, over.y, { steps: 10 })
            const heights = heightsSeen(page, 500)
            await page.mouse.up()

            expect(await heights).toHaveLength(1)
            await expect(entries).toHaveText(order.map((degree) => new RegExp(degree)))
        }
    })

    test("deleting an entry moves focus to the entry above, or to the add button", async ({ page }) => {
        await openSection(page, "Achievements")
        const list = page.getByTestId("editor-section-achievements")
        const entries = list.getByTestId("sortable-item")

        await list.getByRole("button", { name: "Add an achievement" }).click()
        await list.getByRole("button", { name: "Add an achievement" }).click()
        await expect(entries).toHaveCount(2)

        await entries.nth(1).getByRole("button", { name: "Delete item" }).click()
        await expect(entries).toHaveCount(1)
        await expect(entries.first().locator("button[aria-expanded]")).toBeFocused()

        await entries.first().getByRole("button", { name: "Delete item" }).click()
        await expect(entries).toHaveCount(0)
        await expect(list.getByRole("button", { name: "Add an achievement" })).toBeFocused()
        await expect(list.getByText("An award, a competition or an honor")).toBeVisible()
        await expectSaved(page, { achievements: [] })
    })

    test("Present disables Year ended and fills it, and unticking clears it", async ({ page }) => {
        await openSection(page, "Education")
        const list = page.getByTestId("editor-section-education")
        await list.getByRole("button", { name: "Add education" }).click()
        const endYear = list.getByRole("textbox", { name: "Year ended", exact: true })
        const present = list.getByRole("checkbox", { name: "Present", exact: true })

        await endYear.fill("October 2021")
        await present.check()
        await expect(endYear).toBeDisabled()
        await expect(endYear).toHaveValue("Present")
        await expectSaved(page, { education: [{ endYear: "Present", currentEnrolled: true }] })

        await present.uncheck()
        await expect(endYear).toBeEnabled()
        await expect(endYear).toHaveValue("")
        await expectSaved(page, { education: [{ endYear: "", currentEnrolled: false }] })
    })
})

// dnd-kit's KeyboardSensor adds its arrow-key listener in a setTimeout after pick-up.
const afterPickUp = (page: Page) => page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 0)))

const transitionsEnd = (entry: Locator) =>
    entry.evaluate((element) =>
        Promise.all(element.getAnimations({ subtree: true }).map((animation) => animation.finished)),
    )

const heightsSeen = (page: Page, duration: number) =>
    page.evaluate(async (ms) => {
        const seen = new Set<number>()
        const start = performance.now()
        while (performance.now() - start < ms) {
            const cards = [...document.querySelectorAll("[data-testid=sortable-item]")]
            seen.add(Math.round(cards.reduce((sum, card) => sum + card.getBoundingClientRect().height, 0)))
            await new Promise(requestAnimationFrame)
        }
        return [...seen]
    }, duration)

const openSection = async (page: Page, tab: string) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/")
    await page.getByRole("button", { name: "Get started" }).click()
    await page.getByRole("button", { name: "I understand" }).click()
    await page.getByRole("button", { name: tab, exact: true }).click()
}
