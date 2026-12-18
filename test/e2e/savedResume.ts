import { expect, type Page } from "@playwright/test"
import { readFileSync } from "fs"
import path from "path"
import { fileURLToPath } from "url"

export const readSavedResume = (page: Page) =>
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

export const expectSaved = (page: Page, state: Record<string, unknown>) =>
    expect.poll(() => readSavedResume(page)).toMatchObject(state)

const fixturePath = path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    "..",
    "fixtures",
    "resume-import-valid.json",
)

export const loadUnreadableRecord = async (page: Page) => {
    const record = JSON.stringify({
        state: { ...JSON.parse(readFileSync(fixturePath, "utf8")), schemaVersion: 5 },
        version: 0,
    })
    await page.goto("/")
    await expect(page.getByRole("button", { name: "Get started" })).toBeVisible()
    await page.evaluate(
        (value) =>
            new Promise<void>((resolve, reject) => {
                const request = indexedDB.open("rmLocalData")
                request.onerror = () => reject(request.error)
                request.onsuccess = () => {
                    const db = request.result
                    const write = db
                        .transaction("rmStorage", "readwrite")
                        .objectStore("rmStorage")
                        .put(value, "resumeData")
                    write.onerror = () => reject(write.error)
                    write.onsuccess = () => {
                        db.close()
                        resolve()
                    }
                }
            }),
        record,
    )
    await page.reload()
    return record
}
