import { expect, type Page } from "@playwright/test"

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
