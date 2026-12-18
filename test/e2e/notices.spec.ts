import { expect } from "@playwright/test"
import { readFileSync } from "fs"
import { loadUnreadableRecord } from "./savedResume"
import { test } from "./strictStyles"

test.describe("app notices", () => {
    test("the privacy notice blocks the editor until I understand and reopens from the footer", async ({ page }) => {
        await page.goto("/")
        await page.getByRole("button", { name: "Get started" }).click()

        const notice = page.getByRole("dialog", { name: "Privacy & Security Notice" })
        await expect(notice).toBeVisible()
        await page.keyboard.press("Escape")
        await page.mouse.click(4, 4)
        await expect(notice).toBeVisible()
        await expect(notice.getByRole("button", { name: "Close privacy notice" })).toHaveCount(0)

        await page.getByRole("button", { name: "I understand" }).click()
        await expect(page.getByRole("dialog")).toHaveCount(0)

        await page.getByRole("contentinfo").getByRole("button", { name: "Privacy" }).click()
        await expect(notice).toBeVisible()
        await page.keyboard.press("Escape")
        await expect(page.getByRole("dialog")).toHaveCount(0)

        await page.getByRole("contentinfo").getByRole("button", { name: "Privacy" }).click()
        await page.getByRole("button", { name: "I understand" }).click()
        await expect(page.getByRole("dialog")).toHaveCount(0)
    })

    test("an unreadable saved record shows a notice whose Download copy saves the record as it was", async ({
        page,
    }) => {
        const record = await loadUnreadableRecord(page)

        await page.getByRole("button", { name: "Get started" }).click()
        await page.getByRole("button", { name: "I understand" }).click()

        const notice = page.getByRole("alert").filter({ hasText: "Saved data could not be loaded" })
        await expect(notice).toBeVisible()
        const download = page.waitForEvent("download")
        await notice.getByRole("button", { name: "Download copy" }).click()
        expect(readFileSync(await (await download).path(), "utf8")).toBe(record)

        await notice.getByRole("button", { name: "Dismiss notification" }).click()
        await expect(notice).toHaveCount(0)
    })
})
