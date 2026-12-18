import { expect, type Page } from "@playwright/test"
import { test } from "./strictStyles"

const expectDarkMantineWithoutStyleElements = async (page: Page) => {
    await expect(page.locator("html")).toHaveAttribute("data-mantine-color-scheme", "dark")
    await expect(page.locator("style[data-mantine-styles]")).toHaveCount(0)
    const body = await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue("--mantine-color-body").trim(),
    )
    expect(body).toBe("#06090f")
}

test.describe("Mantine theme", () => {
    test("the landing page, privacy dialog and editor run in the dark Mantine theme with no Mantine <style> element", async ({
        page,
    }) => {
        await page.goto("/")
        await expect(page.getByText("This is Resume Makinator")).toBeVisible()
        await expectDarkMantineWithoutStyleElements(page)

        await page.getByRole("button", { name: "Get started" }).click()
        await expect(page.getByRole("button", { name: "I understand" })).toBeVisible()
        await expectDarkMantineWithoutStyleElements(page)

        await page.getByRole("button", { name: "I understand" }).click()
        await page.getByRole("button", { name: "Template Settings" }).click()
        await expect(page.getByRole("button", { name: "Template Settings" })).toHaveAttribute("aria-current", "page")
        await expectDarkMantineWithoutStyleElements(page)
    })
})
