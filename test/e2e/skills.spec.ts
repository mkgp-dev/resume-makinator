import { expect } from "@playwright/test"
import { readFileSync } from "fs"
import { expectSaved } from "./savedResume"
import { test } from "./strictStyles"

const importFixture = new URL("../fixtures/resume-import-valid.json", import.meta.url)

test("soft skills and a core skill persist after reload", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/")
    await page.getByRole("button", { name: "Get started" }).click()
    await page.getByRole("button", { name: "I understand" }).click()
    await page.getByRole("button", { name: "Skills", exact: true }).click()

    await page.getByRole("button", { name: "Add a soft skill" }).click()
    const softSkills = page.getByRole("combobox", { name: "Soft skills" })
    await softSkills.fill("teamwork")
    await softSkills.press("Enter")
    await softSkills.press("Escape")

    const list = page.getByTestId("editor-section-coreSkills")
    await list.getByRole("button", { name: "Add a core skill" }).click()
    await list.getByRole("combobox", { name: "Language", exact: true }).fill("rust")
    await list.getByRole("button", { name: "Add a framework" }).click()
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
    const subtitleAndTag = entry.getByText("React", { exact: true }).filter({ visible: true })
    await expect(subtitleAndTag).toHaveCount(2)
})

test("the skill list adds only the highlighted name and closes on Escape from the button", async ({ page }) => {
    await page.goto("/")
    await page.getByRole("button", { name: "Get started" }).click()
    await page.getByRole("button", { name: "I understand" }).click()
    await page.getByRole("button", { name: "Skills", exact: true }).click()

    const add = page.getByRole("button", { name: "Add a soft skill" })
    const search = page.getByRole("combobox", { name: "Soft skills" })
    const removeButtons = page.getByRole("button", { name: /^Remove / })
    await add.click()
    await expect(search).toBeFocused()
    await search.fill("communication")
    await search.press("Enter")
    await expect(search).toHaveValue("")
    await search.fill("communication")
    await search.press("Enter")
    await expect(removeButtons).toHaveCount(1)

    await search.fill("")
    await search.press("ArrowDown")
    await search.press("Enter")
    await expect(removeButtons).toHaveCount(2)
    await search.press("Enter")
    await expect(removeButtons).toHaveCount(2)

    await page.getByRole("button", { name: "Remove Communication" }).click()
    await expect(add).toBeFocused()
    await add.press("Escape")
    await expect(search).toHaveCount(0)
    await expect(add).toBeFocused()
})

test("retyping a tag adds nothing, and removing one of two equal tags keeps the other", async ({ page }) => {
    await page.goto("/")
    await page.getByRole("button", { name: "Get started" }).click()
    await page.getByRole("button", { name: "I understand" }).click()
    await page.getByRole("button", { name: "Transfer Data" }).click()
    const data = JSON.parse(readFileSync(importFixture, "utf8"))
    data.personalDetails.knownLanguages = ["Malay", "French", "Malay", "Dutch"]
    await page.locator('input[type="file"]').setInputFiles({
        name: "repeated.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(data)),
    })
    await page.getByRole("button", { name: "About You" }).click()

    const tags = page.getByRole("group", { name: "Languages" }).getByRole("listitem")
    await page.getByRole("button", { name: "Remove Malay" }).first().click()
    await expectSaved(page, { personalDetails: { knownLanguages: ["French", "Malay", "Dutch"] } })
    await expect(tags).toHaveText([/^French/, /^Malay/, /^Dutch/, "+ Add"])

    await page.getByRole("button", { name: "Add a language" }).click()
    const search = page.getByRole("combobox", { name: "Languages" })
    await search.fill("malay")
    await search.press("Enter")
    await search.fill("german")
    await search.press("Enter")
    await expect(tags).toHaveText([/^French/, /^Malay/, /^Dutch/, /^German/, "+ Add"])
})
