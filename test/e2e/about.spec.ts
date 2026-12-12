import { expect, test } from "@playwright/test"
import { expectSaved } from "./savedResume"

test.describe("resume editor", () => {
    test("about form values persist after reload", async ({ page }) => {
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByRole("textbox", { name: "Name" }).fill("Ada Lovelace")
        await page.getByRole("textbox", { name: "Position (Optional)" }).fill("Analyst")

        await expectSaved(page, { personalDetails: { fullName: "Ada Lovelace", jobTitle: "Analyst" } })
        await page.reload()

        await expect(page.getByRole("textbox", { name: "Name" })).toHaveValue("Ada Lovelace")
        await expect(page.getByRole("textbox", { name: "Position (Optional)" })).toHaveValue("Analyst")
        await expect(page.getByRole("button", { name: "I understand" })).toHaveCount(0)
    })

    test("language multiselect selects an option on the first click", async ({ page }) => {
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        await page.getByLabel("Languages").click()
        await page.getByLabel("Languages").fill("Tagalog")
        await page.getByRole("option", { name: "Tagalog" }).click()
        await page.keyboard.press("Escape")

        await expect(page.getByText("Tagalog", { exact: true }).first()).toBeVisible()
    })
})
