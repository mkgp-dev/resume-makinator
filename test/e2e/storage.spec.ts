import { expect } from "@playwright/test"
import { readFileSync } from "fs"
import path from "path"
import { fileURLToPath } from "url"
import { expectSaved, readSavedResume } from "./savedResume"
import { test } from "./strictStyles"

const fixturePath = path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    "..",
    "fixtures",
    "resume-import-valid.json",
)

test.describe("saved data", () => {
    test("a resume that localForage saved in 4.0.x opens and keeps saving", async ({ page }) => {
        const resume = JSON.parse(readFileSync(fixturePath, "utf8"))
        const record = JSON.stringify({
            state: { ...resume, schemaVersion: 4, hasAcknowledgedPrivacy: true },
            version: 0,
        })
        await page.goto("/robots.txt")
        await page.evaluate(
            (value) =>
                new Promise<void>((resolve, reject) => {
                    const request = indexedDB.open("rmLocalData", 2)
                    request.onerror = () => reject(request.error)
                    request.onupgradeneeded = () => {
                        request.result.createObjectStore("rmStorage").put(value, "resumeData")
                        request.result.createObjectStore("local-forage-detect-blob-support")
                    }
                    request.onsuccess = () => {
                        request.result.close()
                        resolve()
                    }
                }),
            record,
        )

        await page.goto("/about")
        await expect(page.getByRole("textbox", { name: "Name" })).toHaveValue(resume.personalDetails.fullName)

        await page.getByRole("textbox", { name: "Name" }).fill("Ada Lovelace")
        await expectSaved(page, { personalDetails: { fullName: "Ada Lovelace" }, education: resume.education })
        await page.reload()
        await expect(page.getByRole("textbox", { name: "Name" })).toHaveValue("Ada Lovelace")
    })

    test("a browser that refuses IndexedDB opens the editor with a notice and saves nothing until a reset", async ({
        page,
    }) => {
        await page.addInitScript(() => {
            const open = IDBFactory.prototype.open
            IDBFactory.prototype.open = () => {
                throw new DOMException("denied", "SecurityError")
            }
            Object.assign(window, { allowIndexedDB: () => (IDBFactory.prototype.open = open) })
        })
        await page.goto("/about")
        await page.getByRole("button", { name: "I understand" }).click()
        const notice = page.getByRole("alert").filter({ hasText: "changes will not be saved" })
        await expect(notice).toBeVisible()

        await page.evaluate("allowIndexedDB()")
        await page.getByRole("textbox", { name: "Name" }).fill("Ada Lovelace")
        expect(await readSavedResume(page)).toBeNull()

        await page.getByRole("button", { name: "Transfer Data" }).click()
        await page.getByRole("button", { name: "Reset" }).click()
        await page.getByRole("dialog").getByRole("button", { name: "Reset" }).click()
        await expectSaved(page, { personalDetails: { fullName: "" } })
        await expect(notice).toHaveCount(0)
    })
})
