import { describe, expect, it } from "vitest"
import { DEFAULT_RESUME } from "@/entities/resume/constants/defaultResume"
import { readResumeFile, writeResumeFile } from "@/entities/resume/lib/importExport"
import { validateImportData } from "@/entities/resume/validation/import"
import fixture from "../../../../test/fixtures/resume-import-valid.json"

const fixtureText = JSON.stringify(fixture)

describe("resume files", () => {
    it("reads a file with no schemaVersion as the current shape", () => {
        expect(fixture).not.toHaveProperty("schemaVersion")
        expect(readResumeFile(fixtureText)).toEqual(validateImportData(fixture))
    })

    it("writes schemaVersion 4 and reads its own file back", () => {
        const data = validateImportData(fixture)
        if (!data) throw new Error("fixture no longer validates")
        const text = writeResumeFile({ ...DEFAULT_RESUME, ...data })

        expect(JSON.parse(text).schemaVersion).toBe(4)
        expect(readResumeFile(text)).toEqual(data)
    })

    it.each([5, 3, "4", null])("refuses a file with schemaVersion %j", (schemaVersion) => {
        expect(readResumeFile(JSON.stringify({ ...fixture, schemaVersion }))).toBeNull()
    })

    it("refuses a file that is not JSON", () => {
        expect(readResumeFile("{ not json")).toBeNull()
    })
})
