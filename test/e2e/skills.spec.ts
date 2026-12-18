import { expect } from "@playwright/test"
import { expectSaved } from "./savedResume"
import { test } from "./strictStyles"

test("soft skills and a core skill persist after reload", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/")
    await page.getByRole("button", { name: "Get started" }).click()
    await page.getByRole("button", { name: "I understand" }).click()
    await page.getByRole("button", { name: "Skills", exact: true }).click()

    const softSkills = page.getByRole("combobox", { name: "Soft skills" })
    await softSkills.fill("teamwork")
    await softSkills.press("Enter")
    await softSkills.press("Escape")

    const list = page.getByTestId("editor-section-coreSkills")
    await list.getByRole("button", { name: "Add an item" }).click()
    await list.getByRole("combobox", { name: "Language", exact: true }).fill("rust")
    const frameworks = list.getByRole("combobox", { name: "Frameworks" })
    await frameworks.fill("react")
    await frameworks.press("Enter")

    await expectSaved(page, {
        softSkills: ["Teamwork"],
        coreSkills: [{ devLanguage: "Rust", devFramework: ["React"] }],
    })
    await page.reload()
    await page.getByRole("button", { name: "Skills", exact: true }).click()

    await expect(page.getByText("Teamwork", { exact: true }).filter({ visible: true })).toHaveCount(1)
    const entry = list.getByTestId("sortable-item")
    await expect(entry).toHaveAttribute("data-expanded", "true")
    await expect(list.getByRole("combobox", { name: "Language", exact: true })).toHaveValue("Rust")
    const subtitleAndPill = entry.getByText("React", { exact: true }).filter({ visible: true })
    await expect(subtitleAndPill).toHaveCount(2)
})
